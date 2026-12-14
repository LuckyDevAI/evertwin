CREATE OR REPLACE FUNCTION public.verify_heir_otp(_otp_hash text, _heir_email text)
RETURNS TABLE(token_id uuid, heir_id uuid, owner_id uuid, anniversary_year integer, expires_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH eligible AS (
    SELECT hat.id, hat.heir_id, hat.owner_id, hat.anniversary_year, hat.expires_at
    FROM public.heir_access_tokens AS hat
    JOIN public.heirs AS h ON h.id = hat.heir_id
    WHERE hat.otp_code = _otp_hash
      AND hat.used_at IS NULL
      AND hat.expires_at > now()
      AND lower(h.heir_email) = lower(_heir_email)
      AND h.is_deleted = false
      AND (
        h.heir_user_id = auth.uid()
        OR (
          h.heir_user_id IS NULL
          AND lower(h.heir_email) = public.current_verified_email()
        )
      )
    ORDER BY hat.created_at DESC
    LIMIT 1
    FOR UPDATE OF hat
  ), consumed AS (
    UPDATE public.heir_access_tokens AS target
    SET used_at = now()
    FROM eligible
    WHERE target.id = eligible.id
    RETURNING eligible.id, eligible.heir_id, eligible.owner_id,
      eligible.anniversary_year, eligible.expires_at
  ), granted AS (
    UPDATE public.heirs AS h
    SET access_granted_at = COALESCE(h.access_granted_at, now()),
        heir_user_id = COALESCE(h.heir_user_id, auth.uid()),
        updated_at = now()
    FROM consumed
    WHERE h.id = consumed.heir_id
    RETURNING consumed.id, consumed.heir_id, consumed.owner_id,
      consumed.anniversary_year, consumed.expires_at
  )
  SELECT granted.id, granted.heir_id, granted.owner_id,
    granted.anniversary_year, granted.expires_at
  FROM granted;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.verify_heir_otp(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_heir_otp(text, text) TO authenticated, service_role;