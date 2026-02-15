
-- Drop the overly permissive anon SELECT policy on webauthn_challenges
DROP POLICY IF EXISTS "Anyone can read challenges by email" ON public.webauthn_challenges;

-- Create a restrictive policy: anon can only read challenges matching a specific email header
-- The edge function handles challenge lookup server-side, so anon doesn't need direct SELECT access
-- Instead, we keep the authenticated user policies which are already properly scoped
