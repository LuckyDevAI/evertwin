-- Table for user's social media links
CREATE TABLE public.social_links (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  platform text NOT NULL,
  url text NOT NULL,
  is_active boolean DEFAULT true,
  last_scan_at timestamp with time zone,
  scan_frequency_days integer DEFAULT 7,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, url)
);

-- Table for scraped social content
CREATE TABLE public.social_content (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  social_link_id uuid NOT NULL REFERENCES public.social_links(id) ON DELETE CASCADE,
  content_type text NOT NULL, -- 'post', 'photo', 'video', 'story', etc.
  content_text text,
  content_url text,
  media_urls text[], -- array of media URLs
  original_date timestamp with time zone,
  scraped_at timestamp with time zone NOT NULL DEFAULT now(),
  is_visible boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_content ENABLE ROW LEVEL SECURITY;

-- RLS for social_links
CREATE POLICY "Users can view their social links"
ON public.social_links FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their social links"
ON public.social_links FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their social links"
ON public.social_links FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their social links"
ON public.social_links FOR DELETE
USING (auth.uid() = user_id);

-- RLS for social_content
CREATE POLICY "Users can view their social content"
ON public.social_content FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their social content"
ON public.social_content FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their social content"
ON public.social_content FOR DELETE
USING (auth.uid() = user_id);

-- System insert policy for edge function
CREATE POLICY "System can insert social content"
ON public.social_content FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_social_links_user ON public.social_links(user_id);
CREATE INDEX idx_social_content_user ON public.social_content(user_id);
CREATE INDEX idx_social_content_link ON public.social_content(social_link_id);

-- Trigger for updated_at
CREATE TRIGGER update_social_links_updated_at
BEFORE UPDATE ON public.social_links
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_social_content_updated_at
BEFORE UPDATE ON public.social_content
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();