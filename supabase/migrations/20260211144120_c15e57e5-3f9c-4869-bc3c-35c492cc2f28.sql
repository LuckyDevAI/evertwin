DROP FUNCTION IF EXISTS public.admin_get_profiles();

CREATE OR REPLACE FUNCTION public.admin_get_profiles()
 RETURNS TABLE(user_id uuid, email text, display_name text, first_name text, last_name text, phone text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  RETURN QUERY
  SELECT p.user_id, p.email, p.display_name, p.first_name, p.last_name, p.phone, p.created_at
  FROM profiles p
  ORDER BY p.created_at DESC;
END;
$function$;