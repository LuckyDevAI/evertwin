
-- Fix search_path for hash_otp_code function
CREATE OR REPLACE FUNCTION public.hash_otp_code(otp text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT encode(extensions.digest(otp::bytea, 'sha256'), 'hex')
$$;
