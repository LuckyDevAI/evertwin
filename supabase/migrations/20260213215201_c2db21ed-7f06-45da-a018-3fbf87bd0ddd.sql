-- vapid_keys: Add restrictive admin-only SELECT policy (private keys should never be client-accessible)
CREATE POLICY "Only admins can view vapid keys"
ON public.vapid_keys
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can insert vapid keys"
ON public.vapid_keys
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can update vapid keys"
ON public.vapid_keys
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can delete vapid keys"
ON public.vapid_keys
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));