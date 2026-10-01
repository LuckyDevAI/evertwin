CREATE TABLE public.elevenlabs_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  function_name text NOT NULL,
  kind text NOT NULL DEFAULT 'tts',
  characters integer NOT NULL DEFAULT 0,
  success boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.elevenlabs_usage TO authenticated;
GRANT ALL ON public.elevenlabs_usage TO service_role;
ALTER TABLE public.elevenlabs_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read elevenlabs usage" ON public.elevenlabs_usage FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX elevenlabs_usage_created_idx ON public.elevenlabs_usage (created_at DESC);