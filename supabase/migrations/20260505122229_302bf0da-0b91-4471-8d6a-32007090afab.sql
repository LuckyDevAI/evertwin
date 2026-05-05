DROP POLICY IF EXISTS "Users can read own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Authenticated users can update challenges" ON public.webauthn_challenges;