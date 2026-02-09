
-- Create a security definer function for admin stats
-- Only callable by admins via has_role check
CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result jsonb;
BEGIN
  -- Check admin role
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM profiles),
    'total_admins', (SELECT count(*) FROM user_roles WHERE role = 'admin'),
    'total_managers', (SELECT count(*) FROM user_roles WHERE role = 'manager'),
    'total_reminders', (SELECT count(*) FROM reminders),
    'active_reminders', (SELECT count(*) FROM reminders WHERE is_active = true),
    'total_alarms', (SELECT count(*) FROM alarms),
    'total_stories', (SELECT count(*) FROM stories),
    'total_memories', (SELECT count(*) FROM memories),
    'total_videos', (SELECT count(*) FROM videos),
    'total_voice_samples', (SELECT count(*) FROM voice_samples),
    'total_sport_activities', (SELECT count(*) FROM sport_activities),
    'total_work_experiences', (SELECT count(*) FROM work_experiences),
    'total_music', (SELECT count(*) FROM music_preferences),
    'total_social_links', (SELECT count(*) FROM social_links),
    'total_saved_chats', (SELECT count(*) FROM saved_chats),
    'total_heirs', (SELECT count(*) FROM heirs),
    'recent_users', (SELECT count(*) FROM profiles WHERE created_at > now() - interval '7 days'),
    'total_grocery_items', (SELECT count(*) FROM grocery_items),
    'total_routines', (SELECT count(*) FROM routines)
  ) INTO result;

  RETURN result;
END;
$$;
