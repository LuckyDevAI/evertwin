
CREATE TABLE public.saved_diets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  profile_name text NOT NULL,
  profile jsonb NOT NULL,
  plan jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.saved_diets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own diets" ON public.saved_diets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own diets" ON public.saved_diets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own diets" ON public.saved_diets FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own diets" ON public.saved_diets FOR DELETE USING (auth.uid() = user_id);
