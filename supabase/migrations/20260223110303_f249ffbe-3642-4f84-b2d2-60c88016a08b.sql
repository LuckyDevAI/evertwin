
-- Replace open UPDATE policy on faq_entries with a secure RPC function
DROP POLICY IF EXISTS "Authenticated users can update usage counts" ON public.faq_entries;

-- Create secure function to increment usage/helpful counts
CREATE OR REPLACE FUNCTION public.increment_faq_counter(_entry_id uuid, _counter text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow specific counter names
  IF _counter NOT IN ('usage_count', 'helpful_count', 'not_helpful_count') THEN
    RAISE EXCEPTION 'Invalid counter name';
  END IF;

  -- Require authentication
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF _counter = 'usage_count' THEN
    UPDATE faq_entries SET usage_count = COALESCE(usage_count, 0) + 1, updated_at = now() WHERE id = _entry_id AND is_active = true;
  ELSIF _counter = 'helpful_count' THEN
    UPDATE faq_entries SET helpful_count = COALESCE(helpful_count, 0) + 1, updated_at = now() WHERE id = _entry_id AND is_active = true;
  ELSIF _counter = 'not_helpful_count' THEN
    UPDATE faq_entries SET not_helpful_count = COALESCE(not_helpful_count, 0) + 1, updated_at = now() WHERE id = _entry_id AND is_active = true;
  END IF;
END;
$$;
