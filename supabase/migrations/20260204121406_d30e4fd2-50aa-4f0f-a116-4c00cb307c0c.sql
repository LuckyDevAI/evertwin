-- 1. Drop the overly permissive public policy on memories table
DROP POLICY IF EXISTS "Memories are publicly visible" ON public.memories;

-- 2. Make life-memories storage bucket private
UPDATE storage.buckets SET public = false WHERE id = 'life-memories';

-- 3. Drop public storage policies for life-memories
DROP POLICY IF EXISTS "Life memories are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload life memories" ON storage.objects;

-- 4. Create secure storage policies for life-memories
CREATE POLICY "Users can view their own life memories"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'life-memories' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can upload their own life memories"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'life-memories' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own life memories"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'life-memories' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own life memories"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'life-memories' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 5. Add heir access policy for life-memories storage
CREATE POLICY "Heirs can view authorized life memories"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'life-memories' 
  AND EXISTS (
    SELECT 1 FROM public.heirs
    WHERE heirs.owner_id::text = (storage.foldername(name))[1]
    AND heirs.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  )
);