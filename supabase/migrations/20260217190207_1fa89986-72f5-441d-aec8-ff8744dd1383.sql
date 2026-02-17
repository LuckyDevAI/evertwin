
-- Table for STT transcripts to be used as twin context
CREATE TABLE public.stt_transcripts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  language TEXT DEFAULT 'it-IT',
  duration_seconds INTEGER,
  word_count INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stt_transcripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their STT transcripts"
ON public.stt_transcripts FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
