
-- Make videos bucket private
UPDATE storage.buckets SET public = false WHERE id = 'videos';

-- Drop the public SELECT policy
DROP POLICY IF EXISTS "Videos are publicly accessible" ON storage.objects;

-- Create owner-based SELECT policy
CREATE POLICY "Users can view their own videos"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'videos'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Create owner-based INSERT policy (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' AND schemaname = 'storage' 
    AND policyname = 'Users can upload their own videos'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can upload their own videos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = ''videos'' AND auth.uid()::text = (storage.foldername(name))[1])';
  END IF;
END $$;

-- Create owner-based UPDATE policy
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' AND schemaname = 'storage' 
    AND policyname = 'Users can update their own videos'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can update their own videos" ON storage.objects FOR UPDATE USING (bucket_id = ''videos'' AND auth.uid()::text = (storage.foldername(name))[1])';
  END IF;
END $$;

-- Create owner-based DELETE policy
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' AND schemaname = 'storage' 
    AND policyname = 'Users can delete their own videos'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can delete their own videos" ON storage.objects FOR DELETE USING (bucket_id = ''videos'' AND auth.uid()::text = (storage.foldername(name))[1])';
  END IF;
END $$;

-- Add heir access for videos (matching life-memories pattern)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' AND schemaname = 'storage' 
    AND policyname = 'Heirs can view authorized videos'
  ) THEN
    EXECUTE '
      CREATE POLICY "Heirs can view authorized videos"
      ON storage.objects
      FOR SELECT
      USING (
        bucket_id = ''videos''
        AND EXISTS (
          SELECT 1 FROM public.heirs
          WHERE heirs.owner_id::text = (storage.foldername(name))[1]
          AND heirs.heir_email = (
            SELECT email FROM auth.users WHERE id = auth.uid()
          )::text
        )
      )
    ';
  END IF;
END $$;
