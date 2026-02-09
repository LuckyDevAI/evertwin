
-- RPC to get all profiles (admin only)
CREATE OR REPLACE FUNCTION public.admin_get_profiles()
RETURNS TABLE(user_id uuid, email text, display_name text, first_name text, last_name text, created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  RETURN QUERY
  SELECT p.user_id, p.email, p.display_name, p.first_name, p.last_name, p.created_at
  FROM profiles p
  ORDER BY p.created_at DESC;
END;
$$;
