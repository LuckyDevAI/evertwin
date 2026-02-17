
-- Table for FAQ entries (learned Q&A pairs)
CREATE TABLE public.faq_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT DEFAULT 'generale',
  source TEXT DEFAULT 'manual', -- 'manual', 'learned', 'admin'
  usage_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.faq_entries ENABLE ROW LEVEL SECURITY;

-- FAQ entries are readable by everyone (public knowledge base)
CREATE POLICY "Anyone authenticated can read FAQ entries"
ON public.faq_entries FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Only admins can insert/update/delete FAQ entries
CREATE POLICY "Admins can manage FAQ entries"
ON public.faq_entries FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Allow the system to update usage counts via edge function
CREATE POLICY "Authenticated users can update usage counts"
ON public.faq_entries FOR UPDATE
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Table for FAQ chat history (for learning)
CREATE TABLE public.faq_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  was_helpful BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.faq_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their FAQ conversations"
ON public.faq_conversations FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_faq_entries_updated_at
BEFORE UPDATE ON public.faq_entries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
