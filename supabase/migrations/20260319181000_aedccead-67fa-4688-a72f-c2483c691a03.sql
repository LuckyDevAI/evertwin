
CREATE TABLE public.tabata_presets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  work_seconds integer NOT NULL DEFAULT 20,
  rest_seconds integer NOT NULL DEFAULT 10,
  rounds integer NOT NULL DEFAULT 8,
  sets integer NOT NULL DEFAULT 1,
  warmup_seconds integer NOT NULL DEFAULT 60,
  cooldown_seconds integer NOT NULL DEFAULT 60,
  exercises jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tabata_presets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their tabata presets" ON public.tabata_presets
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.tabata_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  preset_name text,
  work_seconds integer NOT NULL,
  rest_seconds integer NOT NULL,
  rounds integer NOT NULL,
  sets integer NOT NULL,
  total_duration_seconds integer NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tabata_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their tabata history" ON public.tabata_history
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
