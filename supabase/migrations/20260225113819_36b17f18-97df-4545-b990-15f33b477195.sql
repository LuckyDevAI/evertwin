
-- Tabella todos
CREATE TABLE public.todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own todos" ON public.todos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own todos" ON public.todos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own todos" ON public.todos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own todos" ON public.todos FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_todos_updated_at BEFORE UPDATE ON public.todos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Tabella categorie
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366f1',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE INDEX idx_categories_user_id ON public.categories(user_id);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own categories" ON public.categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own categories" ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own categories" ON public.categories FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own categories" ON public.categories FOR DELETE USING (auth.uid() = user_id);

-- Tabella pivot todo <-> categoria (many-to-many)
CREATE TABLE public.todo_tags (
  todo_id uuid NOT NULL REFERENCES public.todos(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (todo_id, category_id)
);

CREATE INDEX idx_todo_tags_todo_id ON public.todo_tags(todo_id);
CREATE INDEX idx_todo_tags_category_id ON public.todo_tags(category_id);

ALTER TABLE public.todo_tags ENABLE ROW LEVEL SECURITY;

-- RLS for todo_tags: users can manage tags on their own todos
CREATE POLICY "Users can view their todo tags" ON public.todo_tags FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.todos WHERE todos.id = todo_tags.todo_id AND todos.user_id = auth.uid())
);
CREATE POLICY "Users can create their todo tags" ON public.todo_tags FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.todos WHERE todos.id = todo_tags.todo_id AND todos.user_id = auth.uid())
);
CREATE POLICY "Users can delete their todo tags" ON public.todo_tags FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.todos WHERE todos.id = todo_tags.todo_id AND todos.user_id = auth.uid())
);
