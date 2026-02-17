
-- Table to track when the twin last "read" each data category
CREATE TABLE public.twin_learning_checkpoints (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  data_category text NOT NULL, -- stories, music, sport, work, saved_chats, stt_transcripts, videos, reminders, routines, social_links
  last_learned_at timestamp with time zone NOT NULL DEFAULT now(),
  items_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, data_category)
);

ALTER TABLE public.twin_learning_checkpoints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own checkpoints"
  ON public.twin_learning_checkpoints
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_twin_learning_checkpoints_updated_at
  BEFORE UPDATE ON public.twin_learning_checkpoints
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
