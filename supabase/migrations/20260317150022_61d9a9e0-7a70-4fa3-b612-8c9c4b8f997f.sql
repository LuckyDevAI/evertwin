CREATE OR REPLACE FUNCTION public.admin_get_subscriptions()
RETURNS TABLE(subscription_id uuid, user_id uuid, email text, display_name text, first_name text, last_name text, plan text, storage_limit_gb integer, price_yearly numeric, starts_at timestamptz, expires_at timestamptz, is_active boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  RETURN QUERY
  SELECT 
    s.id as subscription_id,
    p.user_id,
    p.email,
    p.display_name,
    p.first_name,
    p.last_name,
    s.plan,
    s.storage_limit_gb,
    s.price_yearly,
    s.starts_at,
    s.expires_at,
    s.is_active
  FROM profiles p
  LEFT JOIN LATERAL (
    SELECT * FROM subscriptions sub
    WHERE sub.user_id = p.user_id
    ORDER BY sub.created_at DESC
    LIMIT 1
  ) s ON true
  ORDER BY p.created_at DESC;
END;
$$;