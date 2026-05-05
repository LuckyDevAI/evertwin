DROP POLICY IF EXISTS "Users can update their own challenges" ON public.webauthn_challenges;
CREATE POLICY "Users can update their own challenges (auth)" ON public.webauthn_challenges
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);