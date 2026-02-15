
-- Drop existing policies
DROP POLICY IF EXISTS "Owners can view their heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can add heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can update their heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can delete their heirs" ON public.heirs;

-- Recreate with TO authenticated
CREATE POLICY "Owners can view their heirs"
ON public.heirs FOR SELECT
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can add heirs"
ON public.heirs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their heirs"
ON public.heirs FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their heirs"
ON public.heirs FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);
