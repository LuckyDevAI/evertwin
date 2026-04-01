
-- Remove all RLS policies from vapid_keys so no client can access private keys
-- Edge functions use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS
DROP POLICY IF EXISTS "Only admins can view vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can insert vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can update vapid keys" ON public.vapid_keys;
DROP POLICY IF EXISTS "Only admins can delete vapid keys" ON public.vapid_keys;

-- RLS stays enabled with no policies = deny all client access
-- Service role (used by edge functions) bypasses RLS entirely
