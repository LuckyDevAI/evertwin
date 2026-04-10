
-- 1. Fix vapid_keys: replace permissive false policy with RESTRICTIVE policy
DROP POLICY IF EXISTS "No public access to VAPID keys" ON public.vapid_keys;

CREATE POLICY "Deny all access to VAPID keys"
ON public.vapid_keys
AS RESTRICTIVE
FOR ALL
TO public
USING (false)
WITH CHECK (false);

-- 2. Fix has_role: restrict to only check caller's own roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
  AND (_user_id = auth.uid())
$$;
