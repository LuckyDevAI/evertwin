DROP POLICY IF EXISTS "Anyone authenticated can read FAQ entries" ON public.faq_entries;
CREATE POLICY "Authenticated can read active FAQ entries" ON public.faq_entries FOR SELECT TO authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Authenticated users can read models" ON public.qwen3_models;
CREATE POLICY "Signed-in users can read model catalog" ON public.qwen3_models FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
COMMENT ON TABLE public.qwen3_models IS 'Global model catalog, readable by signed-in users only; no personal data.';