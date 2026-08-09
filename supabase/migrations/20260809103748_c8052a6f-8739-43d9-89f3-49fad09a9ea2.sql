DROP POLICY IF EXISTS "Users can upload their own life memories" ON storage.objects;
CREATE POLICY "Users can upload their own life memories" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'life-memories' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can update their own life memories" ON storage.objects;
CREATE POLICY "Users can update their own life memories" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'life-memories' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'life-memories' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete their own life memories" ON storage.objects;
CREATE POLICY "Users can delete their own life memories" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'life-memories' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can view their own life memories" ON storage.objects;
CREATE POLICY "Users can view their own life memories" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'life-memories' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can upload their own videos" ON storage.objects;
CREATE POLICY "Users can upload their own videos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'videos' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can update their own videos" ON storage.objects;
CREATE POLICY "Users can update their own videos" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'videos' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'videos' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete their own videos" ON storage.objects;
CREATE POLICY "Users can delete their own videos" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'videos' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can view their own videos" ON storage.objects;
CREATE POLICY "Users can view their own videos" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'videos' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can upload their voice samples" ON storage.objects;
CREATE POLICY "Users can upload their voice samples" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'voice-samples' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete their voice samples" ON storage.objects;
CREATE POLICY "Users can delete their voice samples" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'voice-samples' AND (auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can view their voice samples" ON storage.objects;
CREATE POLICY "Users can view their voice samples" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'voice-samples' AND (auth.uid())::text = (storage.foldername(name))[1]);