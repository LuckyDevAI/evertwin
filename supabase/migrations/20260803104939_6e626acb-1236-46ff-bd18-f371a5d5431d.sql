-- Harden heir access tokens: OTP codes must never be readable via the API
REVOKE SELECT ON public.heir_access_tokens FROM authenticated;
REVOKE SELECT ON public.heir_access_tokens FROM anon;

GRANT SELECT (id, heir_id, owner_id, anniversary_year, created_at, expires_at, used_at)
  ON public.heir_access_tokens TO authenticated;

GRANT ALL ON public.heir_access_tokens TO service_role;

-- Heirs may only see token metadata for already-used tokens (audit trail),
-- never pending/valid ones. Validation happens exclusively via verify_heir_otp().
DROP POLICY IF EXISTS "Heirs can view their tokens" ON public.heir_access_tokens;
CREATE POLICY "Heirs can view their used token history"
ON public.heir_access_tokens
FOR SELECT
TO authenticated
USING (
  used_at IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.heirs h
    WHERE h.id = heir_access_tokens.heir_id
      AND h.is_deleted = false
      AND (
        h.heir_user_id = auth.uid()
        OR (h.heir_user_id IS NULL AND lower(h.heir_email) = public.current_verified_email())
      )
  )
);