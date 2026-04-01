
-- 1. Fix vapid_keys policies: change from {public} to {authenticated}
DROP POLICY IF EXISTS "Only admins can view vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can insert vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can update vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can delete vapid keys" ON public.vapid_keys;

CREATE POLICY "Only admins can view vapid keys" ON public.vapid_keys
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can insert vapid keys" ON public.vapid_keys
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can update vapid keys" ON public.vapid_keys
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can delete vapid keys" ON public.vapid_keys
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix heir storage policies to check access_granted_at and is_deleted
DROP POLICY IF EXISTS "Heirs can view authorized life memories" ON storage.objects;
CREATE POLICY "Heirs can view authorized life memories" ON storage.objects
  FOR SELECT TO public
  USING (
    bucket_id = 'life-memories'
    AND EXISTS (
      SELECT 1 FROM heirs
      WHERE heirs.owner_id::text = (storage.foldername(name))[1]
        AND heirs.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
        AND heirs.is_deleted = false
        AND heirs.access_granted_at IS NOT NULL
    )
  );

DROP POLICY IF EXISTS "Heirs can view authorized videos" ON storage.objects;
CREATE POLICY "Heirs can view authorized videos" ON storage.objects
  FOR SELECT TO public
  USING (
    bucket_id = 'videos'
    AND EXISTS (
      SELECT 1 FROM heirs
      WHERE heirs.owner_id::text = (storage.foldername(name))[1]
        AND heirs.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
        AND heirs.is_deleted = false
        AND heirs.access_granted_at IS NOT NULL
    )
  );

-- 3. Add missing UPDATE policies for storage buckets
CREATE POLICY "Users can update their health documents" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'health-documents' AND (auth.uid())::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'health-documents' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their voice samples" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'voice-samples' AND (auth.uid())::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'voice-samples' AND (auth.uid())::text = (storage.foldername(name))[1]);
