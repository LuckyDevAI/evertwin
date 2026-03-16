
-- Create RPC for heir OTP verification (avoids exposing otp_code column)
CREATE OR REPLACE FUNCTION public.verify_heir_otp(_otp_hash text, _heir_email text)
RETURNS TABLE(
  token_id uuid,
  heir_id uuid,
  owner_id uuid,
  anniversary_year integer,
  expires_at timestamptz
)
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
    AND h.heir_email = lower(_heir_email)
    AND h.is_deleted = false
    AND h.access_granted_at IS NOT NULL;
END;
$$;

-- Restrict to authenticated only
REVOKE EXECUTE ON FUNCTION public.verify_heir_otp(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_heir_otp(text, text) TO authenticated;

-- Create RPC for health OTP verification
CREATE OR REPLACE FUNCTION public.verify_health_otp(_otp_hash text)
RETURNS TABLE(
  token_id uuid,
  expires_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    hat.id AS token_id,
    hat.expires_at
  FROM health_access_tokens hat
  WHERE hat.otp_code = _otp_hash
    AND hat.user_id = auth.uid()
    AND hat.used_at IS NULL
    AND hat.expires_at > now()
  ORDER BY hat.created_at DESC
  LIMIT 1;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.verify_health_otp(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_health_otp(text) TO authenticated;
