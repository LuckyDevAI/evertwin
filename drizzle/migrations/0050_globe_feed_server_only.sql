-- The app reads the hazard feed only through the globe-alert function (service role).
DROP POLICY IF EXISTS "Read public Globe feed" ON public.globe_alert_feed;
REVOKE ALL ON public.globe_alert_feed FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.globe_alert_feed TO service_role;
COMMENT ON TABLE public.globe_alert_feed IS 'Server-only cache of public hazard events. RLS is enabled with no policies on purpose: clients receive it through the globe-alert function.';