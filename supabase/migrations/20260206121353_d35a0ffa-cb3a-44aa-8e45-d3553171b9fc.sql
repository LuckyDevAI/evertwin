-- Add missing DELETE policy for health_access_tokens
CREATE POLICY "Users can delete their access tokens"
ON public.health_access_tokens
FOR DELETE
USING (auth.uid() = user_id);