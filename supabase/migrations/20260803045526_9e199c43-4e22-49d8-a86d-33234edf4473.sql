
-- 1. Bind heirs to a real, verified account
ALTER TABLE public.heirs ADD COLUMN IF NOT EXISTS heir_user_id uuid;

CREATE INDEX IF NOT EXISTS heirs_heir_user_id_idx ON public.heirs (heir_user_id);

-- 2. Helper: current user's email, only if it has been verified
CREATE OR REPLACE FUNCTION public.current_verified_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(u.email)
  FROM auth.users u
  WHERE u.id = auth.uid()
    AND u.email_confirmed_at IS NOT NULL
$$;

REVOKE ALL ON FUNCTION public.current_verified_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_verified_email() TO authenticated;

-- 3. Helper: is the current user a granted heir of _owner_id ?
CREATE OR REPLACE FUNCTION public.is_granted_heir(_owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.heirs h
    WHERE h.owner_id = _owner_id
      AND h.is_deleted = false
      AND h.access_granted_at IS NOT NULL
      AND (
        h.heir_user_id = auth.uid()
        OR (
          h.heir_user_id IS NULL
          AND lower(h.heir_email) = public.current_verified_email()
        )
      )
  )
$$;

REVOKE ALL ON FUNCTION public.is_granted_heir(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_granted_heir(uuid) TO authenticated;

-- 4. Claim: permanently bind an unclaimed heir slot to the signed-in verified account
CREATE OR REPLACE FUNCTION public.claim_heir_slots()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email text;
  _count integer;
BEGIN
  _email := public.current_verified_email();
  IF _email IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.heirs
  SET heir_user_id = auth.uid()
  WHERE heir_user_id IS NULL
    AND is_deleted = false
    AND lower(heir_email) = _email;

  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN _count;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_heir_slots() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_heir_slots() TO authenticated;

-- 5. Replace email-only policies with verified, ownership-bound checks
DROP POLICY IF EXISTS "Heirs can view authorized memories" ON public.memories;
CREATE POLICY "Heirs can view authorized memories"
ON public.memories
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_granted_heir(user_id));

DROP POLICY IF EXISTS "Heirs can view their tokens" ON public.heir_access_tokens;
CREATE POLICY "Heirs can view their tokens"
ON public.heir_access_tokens
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.heirs h
    WHERE h.id = heir_access_tokens.heir_id
      AND h.is_deleted = false
      AND (
        h.heir_user_id = auth.uid()
        OR (h.heir_user_id IS NULL AND lower(h.heir_email) = public.current_verified_email())
      )
  )
);

DROP POLICY IF EXISTS "Heirs can view authorized life memories" ON storage.objects;
CREATE POLICY "Heirs can view authorized life memories"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'life-memories'
  AND public.is_granted_heir(((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS "Heirs can view authorized videos" ON storage.objects;
CREATE POLICY "Heirs can view authorized videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'videos'
  AND public.is_granted_heir(((storage.foldername(name))[1])::uuid)
);

-- 6. OTP verification must also respect the binding
CREATE OR REPLACE FUNCTION public.verify_heir_otp(_otp_hash text, _heir_email text)
RETURNS TABLE(token_id uuid, heir_id uuid, owner_id uuid, anniversary_year integer, expires_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT
    hat.id AS token_id,
    hat.heir_id,
    hat.owner_id,
    hat.anniversary_year,
    hat.expires_at
  FROM heir_access_tokens hat
  JOIN heirs h ON h.id = hat.heir_id
  WHERE hat.otp_code = _otp_hash
    AND hat.used_at IS NULL
    AND hat.expires_at > now()
    AND lower(h.heir_email) = lower(_heir_email)
    AND h.is_deleted = false
    AND h.access_granted_at IS NOT NULL
    AND (h.heir_user_id IS NULL OR h.heir_user_id = auth.uid());
END;
$$;
