CREATE TABLE IF NOT EXISTS public.openvoice_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  function_name text NOT NULL,
  kind text NOT NULL DEFAULT 'tts',
  characters integer NOT NULL DEFAULT 0,
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.openvoice_usage TO service_role;

ALTER TABLE public.openvoice_usage ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS openvoice_usage_user_created_idx
  ON public.openvoice_usage (user_id, created_at DESC);