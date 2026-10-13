-- Estende l'assegnazione automatica del ruolo admin anche ad admin.dev.ai@evertwin.ai
CREATE OR REPLACE FUNCTION public.assign_owner_admin_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IN ('amministra@evertwin.ai', 'admin.dev.ai@evertwin.ai') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

-- Backfill: se l'account esiste gia', assegna subito il ruolo admin
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'admin.dev.ai@evertwin.ai'
ON CONFLICT (user_id, role) DO NOTHING;