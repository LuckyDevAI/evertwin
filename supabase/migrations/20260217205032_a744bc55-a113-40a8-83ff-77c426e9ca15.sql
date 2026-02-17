
-- Create a function to hash OTP codes using SHA-256
CREATE OR REPLACE FUNCTION public.hash_otp_code(otp text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT encode(extensions.digest(otp::bytea, 'sha256'), 'hex')
$$;
