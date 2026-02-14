
-- Add DELETE policy so users can clean up their own challenges
CREATE POLICY "Users can delete their own challenges"
ON public.webauthn_challenges
FOR DELETE
USING (auth.uid() = user_id);

-- Add UPDATE policy for users' own challenges
CREATE POLICY "Users can update their own challenges"
ON public.webauthn_challenges
FOR UPDATE
USING (auth.uid() = user_id);

-- Add admin cleanup policy for expired/orphaned challenges
CREATE POLICY "Admins can delete any challenges"
ON public.webauthn_challenges
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));
