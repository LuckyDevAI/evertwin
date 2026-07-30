CREATE TABLE public.family_tree_members (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  relation_label text NOT NULL DEFAULT '',
  generation integer NOT NULL DEFAULT 0,
  position integer NOT NULL DEFAULT 0,
  photo_url text,
  phone text,
  email text,
  link text,
  notes text,
  birth_year text,
  is_deceased boolean NOT NULL DEFAULT false,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_tree_members TO authenticated;
GRANT ALL ON public.family_tree_members TO service_role;

ALTER TABLE public.family_tree_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own family tree"
ON public.family_tree_members FOR ALL TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_family_tree_members_user ON public.family_tree_members (user_id, generation, position);

CREATE TRIGGER update_family_tree_members_updated_at
BEFORE UPDATE ON public.family_tree_members
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER family_tree_members_set_deleted_at
BEFORE UPDATE ON public.family_tree_members
FOR EACH ROW EXECUTE FUNCTION public.set_deleted_at();