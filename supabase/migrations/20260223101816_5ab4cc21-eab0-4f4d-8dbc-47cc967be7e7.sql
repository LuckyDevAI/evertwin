
-- Gemma 3 Sessions
CREATE TABLE IF NOT EXISTS public.gemma3_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL,
  title         TEXT NOT NULL DEFAULT 'Nuova Chat',
  model         TEXT NOT NULL DEFAULT 'gemma3:1b',
  temperature   NUMERIC(3,2) NOT NULL DEFAULT 0.7,
  max_tokens    INT NOT NULL DEFAULT 2048,
  system_prompt TEXT DEFAULT 'You are Gemma, a helpful and concise AI assistant by Google, running locally on the user''s device.',
  total_tokens  INT DEFAULT 0,
  archived      BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- Gemma 3 Messages
CREATE TABLE IF NOT EXISTS public.gemma3_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID NOT NULL REFERENCES public.gemma3_sessions(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL,
  tokens_prompt   INT,
  tokens_eval     INT,
  duration_ms     INT,
  model           TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gemma3_sessions_user
  ON public.gemma3_sessions(user_id, updated_at DESC)
  WHERE archived = false;

CREATE INDEX IF NOT EXISTS idx_gemma3_messages_session
  ON public.gemma3_messages(session_id, created_at ASC);

-- Auto updated_at trigger
CREATE OR REPLACE FUNCTION public.gemma3_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_gemma3_sessions_upd ON public.gemma3_sessions;
CREATE TRIGGER trg_gemma3_sessions_upd
  BEFORE UPDATE ON public.gemma3_sessions
  FOR EACH ROW EXECUTE FUNCTION public.gemma3_set_updated_at();

-- RLS
ALTER TABLE public.gemma3_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gemma3_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gemma3_sessions_owner"
  ON public.gemma3_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "gemma3_messages_owner"
  ON public.gemma3_messages FOR ALL
  USING (session_id IN (SELECT id FROM public.gemma3_sessions WHERE user_id = auth.uid()))
  WITH CHECK (session_id IN (SELECT id FROM public.gemma3_sessions WHERE user_id = auth.uid()));

-- Gemma3 Models reference table
CREATE TABLE IF NOT EXISTS public.gemma3_models (
  name         TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  size_gb      NUMERIC(4,2),
  min_ram_gb   INT,
  vision       BOOLEAN DEFAULT false,
  is_default   BOOLEAN DEFAULT false
);

INSERT INTO public.gemma3_models VALUES
  ('gemma3:1b',  'Gemma 3 1B',  0.8,  4,  false, true),
  ('gemma3:4b',  'Gemma 3 4B',  2.5,  8,  true,  false),
  ('gemma3:12b', 'Gemma 3 12B', 7.8,  16, true,  false),
  ('gemma3:27b', 'Gemma 3 27B', 16.0, 32, true,  false)
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.gemma3_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "gemma3_models_public" ON public.gemma3_models FOR SELECT USING (true);
