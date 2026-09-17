DROP POLICY IF EXISTS "System can insert social content" ON public.social_content;
CREATE POLICY "Users can insert their social content"
ON public.social_content FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND (
    social_link_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.social_links sl
      WHERE sl.id = social_content.social_link_id AND sl.user_id = auth.uid()
    )
  )
);