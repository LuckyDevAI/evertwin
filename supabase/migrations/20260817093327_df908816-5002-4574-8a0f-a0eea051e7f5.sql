DROP POLICY IF EXISTS "Users can create their todo tags" ON public.todo_tags;
CREATE POLICY "Users can create their todo tags"
ON public.todo_tags FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.todos t WHERE t.id = todo_tags.todo_id AND t.user_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = todo_tags.category_id AND c.user_id = auth.uid())
);