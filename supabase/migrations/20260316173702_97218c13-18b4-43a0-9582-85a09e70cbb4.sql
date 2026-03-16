
DROP POLICY "Heirs can view authorized memories" ON public.memories;

CREATE POLICY "Heirs can view authorized memories"
ON public.memories
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM heirs
    WHERE heirs.owner_id = memories.user_id
      AND heirs.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
      AND heirs.is_deleted = false
      AND heirs.access_granted_at IS NOT NULL
  )
);
