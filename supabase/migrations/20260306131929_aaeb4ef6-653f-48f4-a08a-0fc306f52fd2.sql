
-- Blog posts table
CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- Everyone authenticated can read approved posts
CREATE POLICY "Users can read approved posts" ON public.blog_posts
  FOR SELECT TO authenticated
  USING (is_approved = true AND is_hidden = false);

-- Users can read their own posts (even if not approved)
CREATE POLICY "Users can read own posts" ON public.blog_posts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Users can create posts
CREATE POLICY "Users can create posts" ON public.blog_posts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own posts
CREATE POLICY "Users can update own posts" ON public.blog_posts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own posts
CREATE POLICY "Users can delete own posts" ON public.blog_posts
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Admins can manage all posts
CREATE POLICY "Admins can manage all posts" ON public.blog_posts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Blog comments table
CREATE TABLE public.blog_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.blog_comments ENABLE ROW LEVEL SECURITY;

-- Users can read approved comments
CREATE POLICY "Users can read approved comments" ON public.blog_comments
  FOR SELECT TO authenticated
  USING (is_approved = true AND is_hidden = false);

-- Users can read their own comments
CREATE POLICY "Users can read own comments" ON public.blog_comments
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Users can create comments
CREATE POLICY "Users can create comments" ON public.blog_comments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete own comments" ON public.blog_comments
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Admins can manage all comments
CREATE POLICY "Admins can manage all comments" ON public.blog_comments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Blog likes table
CREATE TABLE public.blog_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id)
);

ALTER TABLE public.blog_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read likes" ON public.blog_likes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can like" ON public.blog_likes
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike" ON public.blog_likes
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Enable realtime for blog posts
ALTER PUBLICATION supabase_realtime ADD TABLE public.blog_posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.blog_comments;
