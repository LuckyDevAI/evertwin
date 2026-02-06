-- Create music preferences table
CREATE TABLE public.music_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  artist TEXT,
  album TEXT,
  genre TEXT,
  source TEXT DEFAULT 'manual',
  source_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.music_preferences ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own music" ON public.music_preferences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own music" ON public.music_preferences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own music" ON public.music_preferences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own music" ON public.music_preferences
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE TRIGGER update_music_preferences_updated_at
  BEFORE UPDATE ON public.music_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
