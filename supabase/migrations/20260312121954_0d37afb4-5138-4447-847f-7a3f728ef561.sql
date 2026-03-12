
-- Add soft-delete columns to content tables (heirs uses owner_id)
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'memories', 'stories', 'music_preferences', 'work_experiences',
    'sport_activities', 'social_content', 'saved_chats', 'health_documents',
    'tips', 'reminders', 'routines', 'grocery_items', 'videos',
    'voice_samples', 'alarms', 'todos'
  ])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false', tbl);
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL', tbl);
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_soft_delete ON public.%I (user_id, is_deleted)', tbl, tbl);
  END LOOP;
END $$;

-- heirs uses owner_id
ALTER TABLE public.heirs ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;
ALTER TABLE public.heirs ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_heirs_soft_delete ON public.heirs (owner_id, is_deleted);

-- Function to auto-set deleted_at when is_deleted becomes true
CREATE OR REPLACE FUNCTION public.set_deleted_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.is_deleted = true AND (OLD.is_deleted = false OR OLD.is_deleted IS NULL) THEN
    NEW.deleted_at = now();
  ELSIF NEW.is_deleted = false THEN
    NEW.deleted_at = NULL;
  END IF;
  RETURN NEW;
END;
$$;
