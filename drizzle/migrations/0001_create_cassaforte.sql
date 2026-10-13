CREATE TABLE public.cassaforte_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'secret',
  payload text NOT NULL,
  iv text NOT NULL,
  storage_path text,
  size_bytes bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cassaforte_items TO authenticated;
GRANT ALL ON public.cassaforte_items TO service_role;
ALTER TABLE public.cassaforte_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own vault select" ON public.cassaforte_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own vault insert" ON public.cassaforte_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own vault update" ON public.cassaforte_items FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own vault delete" ON public.cassaforte_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX cassaforte_items_user_idx ON public.cassaforte_items(user_id);

CREATE OR REPLACE FUNCTION public.cassaforte_enforce_quota()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT COALESCE(SUM(size_bytes),0) FROM public.cassaforte_items WHERE user_id = NEW.user_id AND id <> NEW.id) + NEW.size_bytes > 1073741824 THEN
    RAISE EXCEPTION 'Cassaforte piena: limite 1 GB';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER cassaforte_quota BEFORE INSERT OR UPDATE ON public.cassaforte_items FOR EACH ROW EXECUTE FUNCTION public.cassaforte_enforce_quota();

CREATE POLICY "cassaforte own read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'cassaforte' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "cassaforte own insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'cassaforte' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "cassaforte own delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'cassaforte' AND (storage.foldername(name))[1] = auth.uid()::text);