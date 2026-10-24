CREATE TABLE public.telfy_push_devices(
 subscription_id text PRIMARY KEY CHECK (subscription_id ~ '^[A-Za-z0-9-]{8,100}$'),
 user_id uuid NOT NULL,
 platform text NOT NULL CHECK (platform IN ('ios','android')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.telfy_push_devices TO authenticated;
GRANT ALL ON public.telfy_push_devices TO service_role;
ALTER TABLE public.telfy_push_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own Telfy devices" ON public.telfy_push_devices FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE INDEX telfy_push_devices_user_idx ON public.telfy_push_devices(user_id);
COMMENT ON TABLE public.telfy_push_devices IS 'Native OneSignal subscriptions confirmed by the signed-in app; written only by the authenticated telfy function.';