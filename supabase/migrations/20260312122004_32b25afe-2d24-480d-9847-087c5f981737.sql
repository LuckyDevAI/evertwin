
-- Add set_deleted_at triggers to all soft-delete tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'memories', 'stories', 'music_preferences', 'work_experiences',
    'sport_activities', 'social_content', 'saved_chats', 'health_documents',
    'tips', 'reminders', 'routines', 'grocery_items', 'videos',
    'voice_samples', 'alarms', 'todos', 'heirs'
  ])
  LOOP
    EXECUTE format('
      CREATE TRIGGER trg_%s_set_deleted_at
      BEFORE UPDATE ON public.%I
      FOR EACH ROW
      EXECUTE FUNCTION public.set_deleted_at()', tbl, tbl);
  END LOOP;
END $$;
