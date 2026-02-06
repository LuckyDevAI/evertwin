-- Drop and recreate SELECT policies with proper roles
DROP POLICY IF EXISTS "Anyone can view avatar images" ON storage.objects;
DROP POLICY IF EXISTS "Users can list their own avatar files" ON storage.objects;

-- Public read access for viewing avatars (applies to anon + authenticated)
CREATE POLICY "Anyone can view avatar images"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'profile-avatars');
