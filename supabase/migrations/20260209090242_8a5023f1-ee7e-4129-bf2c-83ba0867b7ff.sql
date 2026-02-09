
-- Create subscriptions table
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan text NOT NULL DEFAULT 'free',
  storage_limit_gb integer NOT NULL DEFAULT 1,
  price_yearly numeric NOT NULL DEFAULT 0,
  starts_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '1 year'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can view their own subscription
CREATE POLICY "Users can view their own subscription"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can manage all subscriptions
CREATE POLICY "Admins can manage all subscriptions"
  ON public.subscriptions FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create a function for admin to list all subscriptions with user info
CREATE OR REPLACE FUNCTION public.admin_get_subscriptions()
RETURNS TABLE(
  subscription_id uuid,
  user_id uuid,
  email text,
  display_name text,
  first_name text,
  last_name text,
  plan text,
  storage_limit_gb integer,
  price_yearly numeric,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean
)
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
  LEFT JOIN subscriptions s ON s.user_id = p.user_id AND s.is_active = true
  ORDER BY p.created_at DESC;
END;
$$;

-- Function for admin to assign/update a subscription
CREATE OR REPLACE FUNCTION public.admin_set_subscription(
  _user_id uuid,
  _plan text,
  _storage_limit_gb integer,
  _price_yearly numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  -- Deactivate existing active subscriptions
  UPDATE subscriptions SET is_active = false, updated_at = now()
  WHERE user_id = _user_id AND is_active = true;

  -- Insert new subscription
  INSERT INTO subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at)
  VALUES (_user_id, _plan, _storage_limit_gb, _price_yearly, now(), now() + interval '1 year');
END;
$$;
