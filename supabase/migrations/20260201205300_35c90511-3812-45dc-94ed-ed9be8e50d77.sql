-- Create table for voice samples
CREATE TABLE public.voice_samples (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  duration_seconds INTEGER,
  elevenlabs_voice_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, processing, ready, error
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.voice_samples ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their voice samples"
ON public.voice_samples
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their voice samples"
ON public.voice_samples
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their voice samples"
ON public.voice_samples
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their voice samples"
ON public.voice_samples
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_voice_samples_updated_at
BEFORE UPDATE ON public.voice_samples
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for voice samples
INSERT INTO storage.buckets (id, name, public)
VALUES ('voice-samples', 'voice-samples', false);

-- Storage policies for voice samples
CREATE POLICY "Users can view their voice samples"
ON storage.objects
FOR SELECT
USING (bucket_id = 'voice-samples' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their voice samples"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'voice-samples' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their voice samples"
ON storage.objects
FOR DELETE
USING (bucket_id = 'voice-samples' AND auth.uid()::text = (storage.foldername(name))[1]);