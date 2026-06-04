create policy "Admins can read promo-banners"
on storage.objects for select
to authenticated
using (bucket_id = 'promo-banners' and public.has_role(auth.uid(), 'admin'));