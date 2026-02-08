
CREATE TABLE public.grocery_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  is_bought BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.grocery_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own grocery items"
ON public.grocery_items FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own grocery items"
ON public.grocery_items FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own grocery items"
ON public.grocery_items FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own grocery items"
ON public.grocery_items FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_grocery_items_updated_at
BEFORE UPDATE ON public.grocery_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
