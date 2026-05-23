CREATE TABLE public.external_memories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  supermemory_id text NOT NULL,
  source_url text,
  platform text,
  title text,
  summary text,
  tags text[] DEFAULT '{}'::text[],
  size_bytes integer,
  privacy_tier text NOT NULL DEFAULT 'training' CHECK (privacy_tier IN ('local','private','training')),
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, supermemory_id)
);

ALTER TABLE public.external_memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own external memories"
ON public.external_memories FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users insert own external memories"
ON public.external_memories FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own external memories"
ON public.external_memories FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users delete own external memories"
ON public.external_memories FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX idx_external_memories_user ON public.external_memories(user_id) WHERE is_deleted = false;
CREATE INDEX idx_external_memories_platform ON public.external_memories(user_id, platform) WHERE is_deleted = false;

CREATE TRIGGER trg_external_memories_set_deleted_at
BEFORE UPDATE ON public.external_memories
FOR EACH ROW
EXECUTE FUNCTION public.set_deleted_at();

CREATE TRIGGER trg_external_memories_updated_at
BEFORE UPDATE ON public.external_memories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();