
-- 1. Fix privilege escalation on user_roles: add RESTRICTIVE policy blocking non-admin inserts
-- Drop the existing permissive ALL policy and replace with scoped policies
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;

-- Admin-only SELECT
CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can see their own roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Only admins can INSERT roles
CREATE POLICY "Only admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can UPDATE roles
CREATE POLICY "Only admins can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Only admins can DELETE roles
CREATE POLICY "Only admins can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix webauthn_challenges UPDATE policy: restrict to authenticated only
DROP POLICY IF EXISTS "Service can update challenges" ON public.webauthn_challenges;

CREATE POLICY "Authenticated users can update challenges"
ON public.webauthn_challenges
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);
