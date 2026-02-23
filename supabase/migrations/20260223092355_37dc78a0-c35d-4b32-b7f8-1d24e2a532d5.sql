
-- LM Studio Local AI tables

CREATE TABLE IF NOT EXISTS public.lm_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'New Chat',
  model_id TEXT NOT NULL,
  system_prompt TEXT DEFAULT 'You are a helpful AI assistant running locally.',
  temperature NUMERIC(3,2) DEFAULT 0.7,
  max_tokens INT DEFAULT 2048,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lm_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.lm_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  tokens_used INT,
  duration_ms INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lm_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  lmstudio_url TEXT DEFAULT 'http://localhost:1234',
  default_model TEXT,
  stream_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_lm_messages_conversation ON public.lm_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lm_conversations_user ON public.lm_conversations(user_id, updated_at DESC);

-- Triggers for updated_at
CREATE TRIGGER trg_lm_conversations_updated_at
  BEFORE UPDATE ON public.lm_conversations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_lm_settings_updated_at
  BEFORE UPDATE ON public.lm_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS
ALTER TABLE public.lm_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lm_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lm_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own conversations"
  ON public.lm_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users own messages via conversation"
  ON public.lm_messages FOR ALL USING (
    conversation_id IN (SELECT id FROM public.lm_conversations WHERE user_id = auth.uid())
  ) WITH CHECK (
    conversation_id IN (SELECT id FROM public.lm_conversations WHERE user_id = auth.uid())
  );

CREATE POLICY "Users own settings"
  ON public.lm_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
