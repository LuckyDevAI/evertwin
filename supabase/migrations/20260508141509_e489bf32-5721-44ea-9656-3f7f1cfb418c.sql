
-- Make profile-avatars bucket non-public so files require authenticated access
UPDATE storage.buckets SET public = false WHERE id = 'profile-avatars';

-- Replace the public-read policy with an authenticated-only one
DROP POLICY IF EXISTS "Anyone can view avatar images" ON storage.objects;

CREATE POLICY "Authenticated users can view avatar images"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'profile-avatars');
