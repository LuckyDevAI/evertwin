DROP POLICY IF EXISTS "Owners can create tokens for their heirs" ON public.heir_access_tokens;
CREATE POLICY "Owners can create tokens for their heirs"
ON public.heir_access_tokens FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (
    SELECT 1 FROM public.heirs h
    WHERE h.id = heir_access_tokens.heir_id
      AND h.owner_id = auth.uid()
  )
);