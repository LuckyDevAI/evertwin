-- Add policy for users to list their own files in profile-avatars
CREATE POLICY "Users can list their own avatar files"
ON storage.objects
FOR SELECT
USING (bucket_id = 'profile-avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Drop the old overly broad public select policy and replace it
DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;

-- Re-create public read for viewing avatar images (GET), but scoped properly
CREATE POLICY "Anyone can view avatar images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'profile-avatars');