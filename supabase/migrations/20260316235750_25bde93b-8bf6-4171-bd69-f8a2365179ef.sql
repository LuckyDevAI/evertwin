
-- FIX 1: Revoke public EXECUTE on has_role to prevent admin enumeration via RPC.
-- RLS policies run as the function owner (SECURITY DEFINER), so they still work.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM authenticated;

-- FIX 2: Replace heir_access_tokens SELECT policy to exclude otp_code via a secure view.
-- Step 2a: Create a security-definer view that omits otp_code for heirs.
-- Instead we use column-level grants: revoke SELECT on otp_code from authenticated,
-- then grant SELECT on all other columns.

-- First, revoke all SELECT on the table from authenticated (will re-grant specific columns)
REVOKE SELECT ON public.heir_access_tokens FROM authenticated;
REVOKE SELECT ON public.heir_access_tokens FROM anon;

-- Grant SELECT on non-sensitive columns only
GRANT SELECT (id, heir_id, owner_id, anniversary_year, created_at, expires_at, used_at) ON public.heir_access_tokens TO authenticated;

-- Do the same for health_access_tokens
REVOKE SELECT ON public.health_access_tokens FROM authenticated;
REVOKE SELECT ON public.health_access_tokens FROM anon;

GRANT SELECT (id, user_id, created_at, expires_at, used_at, session_token) ON public.health_access_tokens TO authenticated;
