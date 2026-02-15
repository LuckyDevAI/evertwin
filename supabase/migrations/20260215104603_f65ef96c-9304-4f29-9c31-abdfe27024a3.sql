
-- Rate limit webauthn_challenges: max 10 per email per 5 minutes
CREATE OR REPLACE FUNCTION public.check_webauthn_challenge_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM public.webauthn_challenges
  WHERE email = NEW.email
    AND created_at > now() - interval '5 minutes';

  IF recent_count >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: too many authentication challenges';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_webauthn_challenge_rate_limit
BEFORE INSERT ON public.webauthn_challenges
FOR EACH ROW
EXECUTE FUNCTION public.check_webauthn_challenge_rate_limit();

-- Auto-cleanup expired challenges
CREATE OR REPLACE FUNCTION public.cleanup_expired_webauthn_challenges()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.webauthn_challenges
  WHERE expires_at < now() - interval '1 hour';
  RETURN NEW;
END;
$$;

CREATE TRIGGER cleanup_expired_challenges
AFTER INSERT ON public.webauthn_challenges
FOR EACH ROW
EXECUTE FUNCTION public.cleanup_expired_webauthn_challenges();
