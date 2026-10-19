CREATE TABLE public.gift_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.gift_email_log TO service_role;
ALTER TABLE public.gift_email_log ENABLE ROW LEVEL SECURITY;
CREATE INDEX gift_email_log_user_time ON public.gift_email_log (user_id, created_at);