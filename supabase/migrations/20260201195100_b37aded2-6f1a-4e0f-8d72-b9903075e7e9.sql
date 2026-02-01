-- Create storage bucket for life memories (photos and videos)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'life-memories', 
  'life-memories', 
  true,
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']
);

-- Create table to store memory metadata
CREATE TABLE public.memories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  title TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('image', 'video')),
  year INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- Public read access (memories are visible to everyone - "visibile per sempre")
CREATE POLICY "Memories are publicly visible"
ON public.memories
FOR SELECT
USING (true);

-- Allow anyone to insert memories (for demo - can be restricted to authenticated users later)
CREATE POLICY "Anyone can create memories"
ON public.memories
FOR INSERT
WITH CHECK (true);

-- Storage policies - public read
CREATE POLICY "Life memories are publicly accessible"
ON storage.objects
FOR SELECT
USING (bucket_id = 'life-memories');

-- Allow public uploads to life-memories bucket
CREATE POLICY "Anyone can upload life memories"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'life-memories');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_memories_updated_at
BEFORE UPDATE ON public.memories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();