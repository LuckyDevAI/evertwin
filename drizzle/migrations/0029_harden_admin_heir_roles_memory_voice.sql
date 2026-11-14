DROP TRIGGER IF EXISTS on_auth_user_owner_admin ON auth.users;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
      AND (_user_id = auth.uid() OR coalesce(auth.role(), '') NOT IN ('authenticated', 'anon'))
  )
$$;

CREATE OR REPLACE FUNCTION public.verify_heir_otp(_otp_hash text, _heir_email text)
RETURNS TABLE(token_id uuid, heir_id uuid, owner_id uuid, anniversary_year integer, expires_at timestamp with time zone)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
BEGIN
  RETURN QUERY
  SELECT hat.id, hat.heir_id, hat.owner_id, hat.anniversary_year, hat.expires_at
  FROM heir_access_tokens hat
  JOIN heirs h ON h.id = hat.heir_id
  WHERE hat.otp_code = _otp_hash
    AND hat.used_at IS NULL
    AND hat.expires_at > now()
    AND lower(h.heir_email) = lower(_heir_email)
    AND h.is_deleted = false
    AND h.access_granted_at IS NOT NULL
    AND (
      h.heir_user_id = auth.uid()
      OR (h.heir_user_id IS NULL AND lower(h.heir_email) = public.current_verified_email())
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_supermemory_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.supermemory_id IS DISTINCT FROM OLD.supermemory_id
     AND coalesce(auth.role(), '') IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'supermemory_id cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_supermemory_id ON public.external_memories;
CREATE TRIGGER protect_supermemory_id BEFORE UPDATE ON public.external_memories
FOR EACH ROW EXECUTE FUNCTION public.protect_supermemory_id();

CREATE OR REPLACE FUNCTION public.enforce_voice_sample_path()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.file_path IS NULL OR NEW.file_path NOT LIKE NEW.user_id::text || '/%' OR NEW.file_path LIKE '%..%' THEN
    RAISE EXCEPTION 'invalid voice sample path';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS enforce_voice_sample_path ON public.voice_samples;
CREATE TRIGGER enforce_voice_sample_path BEFORE INSERT OR UPDATE OF file_path, user_id ON public.voice_samples
FOR EACH ROW EXECUTE FUNCTION public.enforce_voice_sample_path();