
-- Table to store saved chat conversations
CREATE TABLE public.saved_chats (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  title text NOT NULL,
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  message_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_chats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own saved chats"
ON public.saved_chats FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own saved chats"
ON public.saved_chats FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved chats"
ON public.saved_chats FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved chats"
ON public.saved_chats FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE TRIGGER update_saved_chats_updated_at
BEFORE UPDATE ON public.saved_chats
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
