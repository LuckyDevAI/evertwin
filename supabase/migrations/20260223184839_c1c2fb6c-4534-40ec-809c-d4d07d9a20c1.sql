
-- Drop the overly permissive anon SELECT policy that exposes all challenges
DROP POLICY IF EXISTS "Anyone can read challenges by email" ON public.webauthn_challenges;

-- Drop the anon INSERT policy - edge functions use service role and bypass RLS
DROP POLICY IF EXISTS "Anyone can insert challenges for auth" ON public.webauthn_challenges;
