CREATE TABLE public.documenti_gemello (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('patente','carta_identita','codice_fiscale')),
  nome_file text NOT NULL,
  storage_path text NOT NULL,
  iv text NOT NULL,
  dati jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documenti_gemello TO authenticated;
GRANT ALL ON public.documenti_gemello TO service_role;
ALTER TABLE public.documenti_gemello ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own documenti_gemello" ON public.documenti_gemello FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_documenti_gemello_updated_at BEFORE UPDATE ON public.documenti_gemello FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_documenti_gemello_set_deleted_at BEFORE UPDATE ON public.documenti_gemello FOR EACH ROW EXECUTE FUNCTION set_deleted_at();

-- Storage RLS per il bucket privato digital-twin-docs (cartella users/<uid>/)
CREATE POLICY "Users upload own twin docs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'digital-twin-docs' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "Users read own twin docs" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'digital-twin-docs' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "Users update own twin docs" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'digital-twin-docs' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "Users delete own twin docs" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'digital-twin-docs' AND (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text);