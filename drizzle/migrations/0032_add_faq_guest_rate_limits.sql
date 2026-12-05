CREATE TABLE public.faq_guest_rate_limits (
  visitor_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.faq_guest_rate_limits TO service_role;

ALTER TABLE public.faq_guest_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE INDEX faq_guest_rate_limits_updated_at_idx
  ON public.faq_guest_rate_limits (updated_at);

CREATE OR REPLACE FUNCTION public.consume_faq_guest_quota(
  p_visitor_hash text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_allowed boolean;
BEGIN
  IF p_visitor_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Identificativo ospite non valido';
  END IF;
  IF p_limit < 1 OR p_limit > 100 OR p_window_seconds < 60 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Parametri quota non validi';
  END IF;

  INSERT INTO public.faq_guest_rate_limits (
    visitor_hash, window_started_at, request_count, updated_at
  ) VALUES (
    p_visitor_hash, now(), 1, now()
  )
  ON CONFLICT (visitor_hash) DO UPDATE SET
    request_count = CASE
      WHEN public.faq_guest_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
        THEN 1
      ELSE least(public.faq_guest_rate_limits.request_count + 1, p_limit + 1)
    END,
    window_started_at = CASE
      WHEN public.faq_guest_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
        THEN now()
      ELSE public.faq_guest_rate_limits.window_started_at
    END,
    updated_at = now()
  RETURNING request_count <= p_limit INTO v_allowed;

  IF random() < 0.01 THEN
    DELETE FROM public.faq_guest_rate_limits
    WHERE updated_at < now() - interval '7 days';
  END IF;

  RETURN v_allowed;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_faq_guest_quota(text, integer, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_faq_guest_quota(text, integer, integer) TO service_role;