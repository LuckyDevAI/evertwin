CREATE TABLE public.twin_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  file_name text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.twin_notes TO authenticated;
GRANT ALL ON public.twin_notes TO service_role;
ALTER TABLE public.twin_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notes select" ON public.twin_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own notes insert" ON public.twin_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own notes update" ON public.twin_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own notes delete" ON public.twin_notes FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX twin_notes_user_created ON public.twin_notes(user_id, created_at DESC);
CREATE TRIGGER twin_notes_updated BEFORE UPDATE ON public.twin_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();