
-- Qwen3 Local AI — Database Schema

-- Model registry
CREATE TABLE IF NOT EXISTS public.qwen3_models (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  size_gb      NUMERIC(5,2),
  context_len  INT DEFAULT 32768,
  is_default   BOOLEAN DEFAULT false,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Seed models
INSERT INTO public.qwen3_models (name, display_name, size_gb, context_len, is_default) VALUES
  ('qwen3:0.6b',  'Qwen3 0.6B',  0.4,  32768, false),
  ('qwen3:1.7b',  'Qwen3 1.7B',  1.1,  32768, false),
  ('qwen3:4b',    'Qwen3 4B',    2.6,  32768, false),
  ('qwen3:8b',    'Qwen3 8B',    5.2,  32768, true),
  ('qwen3:14b',   'Qwen3 14B',   9.0,  32768, false),
  ('qwen3:30b-a3b','Qwen3 30B MoE', 19.0, 32768, false),
  ('qwen3:32b',   'Qwen3 32B',   20.0, 32768, false)
ON CONFLICT (name) DO NOTHING;

-- User settings
CREATE TABLE IF NOT EXISTS public.qwen3_settings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL UNIQUE,
  ollama_url       TEXT NOT NULL DEFAULT 'http://localhost:11434',
  default_model    TEXT NOT NULL DEFAULT 'qwen3:8b',
  thinking_enabled BOOLEAN DEFAULT true,
  temperature      NUMERIC(3,2) DEFAULT 0.7,
  top_p            NUMERIC(4,3) DEFAULT 0.9,
  top_k            INT DEFAULT 20,
  max_tokens       INT DEFAULT 4096,
  system_prompt    TEXT DEFAULT 'You are Qwen3, a helpful and precise AI assistant running locally on the user''s computer.',
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- Chat sessions
CREATE TABLE IF NOT EXISTS public.qwen3_sessions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL,
  title          TEXT NOT NULL DEFAULT 'Nuova Chat',
  model          TEXT NOT NULL DEFAULT 'qwen3:8b',
  thinking_mode  BOOLEAN DEFAULT true,
  temperature    NUMERIC(3,2) DEFAULT 0.7,
  total_tokens   INT DEFAULT 0,
  pinned         BOOLEAN DEFAULT false,
  archived       BOOLEAN DEFAULT false,
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);

-- Messages
CREATE TABLE IF NOT EXISTS public.qwen3_messages (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     UUID NOT NULL REFERENCES public.qwen3_sessions(id) ON DELETE CASCADE,
  role           TEXT NOT NULL,
  content        TEXT NOT NULL,
  thinking       TEXT,
  tokens_prompt  INT,
  tokens_eval    INT,
  duration_ms    INT,
  model          TEXT,
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_qwen3_sessions_user
  ON public.qwen3_sessions(user_id, updated_at DESC)
  WHERE archived = false;

CREATE INDEX IF NOT EXISTS idx_qwen3_messages_session
  ON public.qwen3_messages(session_id, created_at ASC);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.qwen3_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = 'public' AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_qwen3_sessions_upd ON public.qwen3_sessions;
CREATE TRIGGER trg_qwen3_sessions_upd
  BEFORE UPDATE ON public.qwen3_sessions
  FOR EACH ROW EXECUTE FUNCTION public.qwen3_set_updated_at();

DROP TRIGGER IF EXISTS trg_qwen3_settings_upd ON public.qwen3_settings;
CREATE TRIGGER trg_qwen3_settings_upd
  BEFORE UPDATE ON public.qwen3_settings
  FOR EACH ROW EXECUTE FUNCTION public.qwen3_set_updated_at();

-- RLS
ALTER TABLE public.qwen3_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qwen3_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qwen3_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qwen3_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "models_public_read" ON public.qwen3_models FOR SELECT USING (true);

CREATE POLICY "settings_owner" ON public.qwen3_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "sessions_owner" ON public.qwen3_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "messages_owner" ON public.qwen3_messages
  FOR ALL USING (
    session_id IN (
      SELECT id FROM public.qwen3_sessions WHERE user_id = auth.uid()
    )
  ) WITH CHECK (
    session_id IN (
      SELECT id FROM public.qwen3_sessions WHERE user_id = auth.uid()
    )
  );
