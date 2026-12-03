CREATE TABLE public.tts_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  provider text NOT NULL,
  chars integer NOT NULL CHECK (chars > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tts_usage TO authenticated;
GRANT ALL ON public.tts_usage TO service_role;
ALTER TABLE public.tts_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own tts usage" ON public.tts_usage FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE INDEX tts_usage_provider_created_idx ON public.tts_usage (provider, created_at);
CREATE INDEX tts_usage_user_created_idx ON public.tts_usage (user_id, created_at);

CREATE OR REPLACE FUNCTION public.reserve_tts_usage(_user_id uuid, _provider text, _chars integer, _user_daily_cap integer, _monthly_cap bigint)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE used_user bigint; used_month bigint;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('tts_usage:' || _provider));
  SELECT COALESCE(sum(chars),0) INTO used_user FROM tts_usage
    WHERE user_id = _user_id AND provider = _provider AND created_at >= now() - interval '24 hours';
  IF used_user + _chars > _user_daily_cap THEN RETURN 'user_quota'; END IF;
  SELECT COALESCE(sum(chars),0) INTO used_month FROM tts_usage
    WHERE provider = _provider AND created_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  IF used_month + _chars > _monthly_cap THEN RETURN 'monthly_quota'; END IF;
  INSERT INTO tts_usage (user_id, provider, chars) VALUES (_user_id, _provider, _chars);
  RETURN 'ok';
END $$;
REVOKE EXECUTE ON FUNCTION public.reserve_tts_usage(uuid, text, integer, integer, bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_tts_usage(uuid, text, integer, integer, bigint) TO service_role;