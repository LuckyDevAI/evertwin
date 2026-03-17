CREATE OR REPLACE FUNCTION public.admin_set_subscription(_user_id uuid, _plan text, _storage_limit_gb integer, _price_yearly numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _expires interval;
  _expires_at timestamptz;
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  -- Deactivate existing active subscriptions
  UPDATE subscriptions SET is_active = false, updated_at = now()
  WHERE user_id = _user_id AND is_active = true;

  -- Determine expiry
  IF _plan = 'frozen' THEN
    -- Frozen: expired immediately, inactive
    INSERT INTO subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at, is_active)
    VALUES (_user_id, 'frozen', 0, 0, now(), now() - interval '1 second', false);
    RETURN;
  ELSIF _plan = 'free' THEN
    _expires := interval '10 days';
  ELSE
    _expires := interval '1 year';
  END IF;

  INSERT INTO subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at)
  VALUES (_user_id, _plan, _storage_limit_gb, _price_yearly, now(), now() + _expires);
END;
$$;