REVOKE UPDATE ON public.health_access_tokens FROM authenticated, anon;
GRANT UPDATE (used_at, session_token) ON public.health_access_tokens TO authenticated;