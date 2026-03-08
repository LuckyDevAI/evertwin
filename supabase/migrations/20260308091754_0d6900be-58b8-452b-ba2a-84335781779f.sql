
DROP POLICY "Users can read likes" ON public.blog_likes;
CREATE POLICY "Users can read likes" ON public.blog_likes FOR SELECT USING (auth.uid() = user_id);
