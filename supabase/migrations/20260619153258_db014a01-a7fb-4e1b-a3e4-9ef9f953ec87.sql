
CREATE POLICY "Admins can insert promo-banners"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'promo-banners' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update promo-banners"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'promo-banners' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'promo-banners' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete promo-banners"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'promo-banners' AND public.has_role(auth.uid(), 'admin'));
