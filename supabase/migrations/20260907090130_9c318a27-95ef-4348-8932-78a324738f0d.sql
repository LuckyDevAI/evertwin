-- 1) has_role: remove the self-only restriction so cross-user checks are correct
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$function$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;

-- 2) qwen3_models: read-only catalog for signed-in users, no anon access, no writes
REVOKE ALL ON public.qwen3_models FROM anon;
GRANT SELECT ON public.qwen3_models TO authenticated;
GRANT ALL ON public.qwen3_models TO service_role;

-- 3) todo_tags: explicit ownership-scoped UPDATE policy + tighten roles
DROP POLICY IF EXISTS "Users can update their todo tags" ON public.todo_tags;
CREATE POLICY "Users can update their todo tags"
ON public.todo_tags
FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.todos t WHERE t.id = todo_tags.todo_id AND t.user_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = todo_tags.category_id AND c.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.todos t WHERE t.id = todo_tags.todo_id AND t.user_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = todo_tags.category_id AND c.user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can view their todo tags" ON public.todo_tags;
CREATE POLICY "Users can view their todo tags"
ON public.todo_tags
FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.todos t WHERE t.id = todo_tags.todo_id AND t.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users can delete their todo tags" ON public.todo_tags;
CREATE POLICY "Users can delete their todo tags"
ON public.todo_tags
FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.todos t WHERE t.id = todo_tags.todo_id AND t.user_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = todo_tags.category_id AND c.user_id = auth.uid())
);

REVOKE ALL ON public.todo_tags FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.todo_tags TO authenticated;
GRANT ALL ON public.todo_tags TO service_role;