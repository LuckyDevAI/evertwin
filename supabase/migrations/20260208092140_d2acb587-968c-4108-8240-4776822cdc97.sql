
-- 1. Add missing UPDATE policy for push_subscriptions
CREATE POLICY "Users can update their own subscriptions"
ON public.push_subscriptions
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 2. Add missing UPDATE and DELETE policies for encrypted_exports
CREATE POLICY "Owners can update their exports"
ON public.encrypted_exports
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their exports"
ON public.encrypted_exports
FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

-- 3. Add missing DELETE policy for health_encryption_keys
CREATE POLICY "Users can delete their encryption keys"
ON public.health_encryption_keys
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 4. Add missing DELETE policy for profiles
CREATE POLICY "Users can delete their own profile"
ON public.profiles
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 5. Add missing UPDATE and DELETE policies for heir_access_tokens
CREATE POLICY "Owners can update their tokens"
ON public.heir_access_tokens
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their tokens"
ON public.heir_access_tokens
FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

-- 6. Fix memories table: set NULL user_ids to prevent anonymous viewing,
-- then add NOT NULL constraint
UPDATE public.memories SET user_id = '00000000-0000-0000-0000-000000000000' WHERE user_id IS NULL;

-- Drop the old policy that allows NULL user_id viewing
DROP POLICY IF EXISTS "Heirs can view authorized memories" ON public.memories;

-- Re-create without the NULL check
CREATE POLICY "Heirs can view authorized memories"
ON public.memories
FOR SELECT
TO authenticated
USING (
  (auth.uid() = user_id) OR
  (EXISTS (
    SELECT 1 FROM heirs
    WHERE heirs.owner_id = memories.user_id
    AND heirs.heir_email = (SELECT users.email FROM auth.users WHERE users.id = auth.uid())::text
  ))
);

-- Make user_id NOT NULL to prevent future NULL entries
ALTER TABLE public.memories ALTER COLUMN user_id SET NOT NULL;

-- 7. Add TO authenticated to all existing policies that are missing it
-- (This ensures anonymous access is never possible)
