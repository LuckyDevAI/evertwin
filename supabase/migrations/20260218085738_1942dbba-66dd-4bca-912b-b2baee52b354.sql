
-- Create tips/recommendations table for saving useful links
CREATE TABLE public.tips (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'altro',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tips ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own tips" ON public.tips FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own tips" ON public.tips FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own tips" ON public.tips FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own tips" ON public.tips FOR DELETE USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE TRIGGER update_tips_updated_at
BEFORE UPDATE ON public.tips
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
