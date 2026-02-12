-- Update admin_set_subscription to set 10 days for free plans, 1 year for paid
CREATE OR REPLACE FUNCTION public.admin_set_subscription(_user_id uuid, _plan text, _storage_limit_gb integer, _price_yearly numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _expires interval;
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  -- Free plans expire after 10 days, paid plans after 1 year
  IF _plan = 'free' THEN
    _expires := interval '10 days';
  ELSE
    _expires := interval '1 year';
  END IF;

  -- Deactivate existing active subscriptions
  UPDATE subscriptions SET is_active = false, updated_at = now()
  WHERE user_id = _user_id AND is_active = true;

  -- Insert new subscription
  INSERT INTO subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at)
  VALUES (_user_id, _plan, _storage_limit_gb, _price_yearly, now(), now() + _expires);
END;
$function$;

-- Fix existing free subscriptions: set expires_at to starts_at + 10 days
UPDATE subscriptions 
SET expires_at = starts_at + interval '10 days', updated_at = now()
WHERE plan = 'free' AND is_active = true;