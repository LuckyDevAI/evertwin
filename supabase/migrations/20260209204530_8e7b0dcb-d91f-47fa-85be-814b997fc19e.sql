-- Drop the overly permissive anon SELECT policy on webauthn_challenges
DROP POLICY IF EXISTS "Anyone can read challenges by email" ON public.webauthn_challenges;

-- Also drop the anon INSERT/DELETE policies if they exist, since edge functions use service_role
DROP POLICY IF EXISTS "Anyone can create challenges" ON public.webauthn_challenges;
DROP POLICY IF EXISTS "Anyone can delete used challenges" ON public.webauthn_challenges;