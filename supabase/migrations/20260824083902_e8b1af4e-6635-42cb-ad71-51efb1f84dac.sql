DROP POLICY "Owners can update their exports" ON public.encrypted_exports;
CREATE POLICY "Owners can update their exports"
ON public.encrypted_exports
FOR UPDATE
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);