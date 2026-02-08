
-- Table to store VAPID keys (one row per project, managed by the system)
CREATE TABLE public.vapid_keys (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  public_key text NOT NULL,
  private_key text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Only service role can access this table (no user access)
ALTER TABLE public.vapid_keys ENABLE ROW LEVEL SECURITY;

-- No RLS policies = only service_role can read/write

-- Update push_subscriptions to store the full subscription object
ALTER TABLE public.push_subscriptions 
  ADD COLUMN IF NOT EXISTS subscription_json jsonb;
