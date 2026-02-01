-- Drop the overly permissive policy
DROP POLICY "System can insert tokens" ON public.heir_access_tokens;

-- Create a more secure policy - only authenticated owners can insert tokens for their heirs
CREATE POLICY "Owners can create tokens for their heirs"
ON public.heir_access_tokens
FOR INSERT
WITH CHECK (auth.uid() = owner_id);