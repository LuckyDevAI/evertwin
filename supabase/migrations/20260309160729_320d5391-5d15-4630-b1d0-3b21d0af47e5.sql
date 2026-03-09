
CREATE OR REPLACE FUNCTION public.enforce_blog_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    NEW.is_approved := false;
    NEW.is_hidden := false;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_blog_post_moderation
  BEFORE INSERT OR UPDATE ON public.blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_blog_moderation();

CREATE OR REPLACE FUNCTION public.enforce_blog_comment_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    NEW.is_approved := false;
    NEW.is_hidden := false;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_enforce_blog_comment_moderation
  BEFORE INSERT OR UPDATE ON public.blog_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_blog_comment_moderation();
