CREATE TABLE public.legal_acceptances (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_key text NOT NULL,
  document_label text,
  version text NOT NULL DEFAULT '1',
  accepted_at timestamptz NOT NULL DEFAULT now(),
  user_agent text,
  UNIQUE (user_id, document_key)
);

ALTER TABLE public.legal_acceptances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own acceptances"
ON public.legal_acceptances FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users insert own acceptances"
ON public.legal_acceptances FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own acceptances"
ON public.legal_acceptances FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX idx_legal_acceptances_user ON public.legal_acceptances(user_id);