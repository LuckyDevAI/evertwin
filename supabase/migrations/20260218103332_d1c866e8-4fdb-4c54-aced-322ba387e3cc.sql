
-- Tabella conversazioni del gemello digitale
CREATE TABLE public.twin_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabella messaggi delle conversazioni
CREATE TABLE public.twin_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.twin_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  audio_url TEXT,
  tokens_used INTEGER,
  model TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indici per query frequenti
CREATE INDEX idx_twin_messages_conv ON public.twin_messages (conversation_id, created_at);
CREATE INDEX idx_twin_conversations_user ON public.twin_conversations (user_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.twin_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twin_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for twin_conversations
CREATE POLICY "Users can view their own conversations"
  ON public.twin_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own conversations"
  ON public.twin_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own conversations"
  ON public.twin_conversations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own conversations"
  ON public.twin_conversations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for twin_messages (based on conversation ownership)
CREATE POLICY "Users can view messages of their conversations"
  ON public.twin_messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.twin_conversations tc
    WHERE tc.id = twin_messages.conversation_id AND tc.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert messages in their conversations"
  ON public.twin_messages FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.twin_conversations tc
    WHERE tc.id = twin_messages.conversation_id AND tc.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete messages of their conversations"
  ON public.twin_messages FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.twin_conversations tc
    WHERE tc.id = twin_messages.conversation_id AND tc.user_id = auth.uid()
  ));

-- Trigger per updated_at
CREATE TRIGGER update_twin_conversations_updated_at
  BEFORE UPDATE ON public.twin_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
