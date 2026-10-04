CREATE TABLE public.cibus_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  ean text NOT NULL,
  name text,
  brand text,
  image_url text,
  score integer,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cibus_scans TO authenticated;
GRANT ALL ON public.cibus_scans TO service_role;
ALTER TABLE public.cibus_scans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cibus own select" ON public.cibus_scans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "cibus own insert" ON public.cibus_scans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cibus own update" ON public.cibus_scans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cibus own delete" ON public.cibus_scans FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX cibus_scans_user_idx ON public.cibus_scans(user_id, created_at DESC);
CREATE TRIGGER cibus_scans_updated BEFORE UPDATE ON public.cibus_scans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();