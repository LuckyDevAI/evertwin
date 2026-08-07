CREATE TABLE public.loyalty_cards (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  card_number text NOT NULL,
  format text NOT NULL DEFAULT 'CODE128',
  category text NOT NULL DEFAULT 'altro',
  gradient text NOT NULL DEFAULT 'linear-gradient(135deg,#0284c7,#06b6d4)',
  text_color text NOT NULL DEFAULT 'light',
  points integer,
  expiry date,
  notes text NOT NULL DEFAULT '',
  last_used_at timestamptz,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.loyalty_cards TO authenticated;
GRANT ALL ON public.loyalty_cards TO service_role;

ALTER TABLE public.loyalty_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own loyalty cards"
  ON public.loyalty_cards FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own loyalty cards"
  ON public.loyalty_cards FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own loyalty cards"
  ON public.loyalty_cards FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own loyalty cards"
  ON public.loyalty_cards FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_loyalty_cards_updated_at
  BEFORE UPDATE ON public.loyalty_cards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_loyalty_cards_set_deleted_at
  BEFORE UPDATE ON public.loyalty_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_deleted_at();

CREATE INDEX idx_loyalty_cards_user ON public.loyalty_cards(user_id, is_deleted);