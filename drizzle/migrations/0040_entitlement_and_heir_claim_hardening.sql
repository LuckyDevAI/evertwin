CREATE OR REPLACE FUNCTION public.has_active_subscription(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (_user_id = auth.uid() OR coalesce(auth.role(),'') NOT IN ('authenticated','anon'))
    AND (
      EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = _user_id AND r.role = 'admin')
      OR EXISTS (
        SELECT 1 FROM (
          SELECT s.is_active, s.expires_at FROM public.subscriptions s
          WHERE s.user_id = _user_id ORDER BY s.created_at DESC LIMIT 1
        ) l WHERE l.is_active AND (l.expires_at IS NULL OR l.expires_at > now())
      )
    )
$$;
REVOKE EXECUTE ON FUNCTION public.has_active_subscription(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_active_subscription(uuid) TO authenticated, service_role;

DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT policyname, tablename, cmd FROM pg_policies WHERE schemaname='public'
    AND ((tablename='stories' AND cmd IN ('SELECT','INSERT')) OR (tablename='reminders' AND cmd='INSERT'))
  LOOP
    IF p.cmd='SELECT' THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING ((%s) AND (select public.has_active_subscription((select auth.uid()))))',
        p.policyname, p.tablename, (SELECT qual FROM pg_policies WHERE schemaname='public' AND tablename=p.tablename AND policyname=p.policyname));
    ELSE
      EXECUTE format('ALTER POLICY %I ON public.%I WITH CHECK ((%s) AND (select public.has_active_subscription((select auth.uid()))))',
        p.policyname, p.tablename, (SELECT with_check FROM pg_policies WHERE schemaname='public' AND tablename=p.tablename AND policyname=p.policyname));
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.claim_heir_slots()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _email text; _count integer;
BEGIN
  _email := public.current_verified_email();
  IF _email IS NULL THEN RETURN 0; END IF;
  UPDATE public.heirs h SET heir_user_id = auth.uid()
  WHERE h.heir_user_id IS NULL AND h.is_deleted = false AND lower(h.heir_email) = _email
    AND EXISTS (SELECT 1 FROM public.heir_access_tokens t WHERE t.heir_id = h.id AND t.used_at IS NOT NULL);
  GET DIAGNOSTICS _count = ROW_COUNT;
  RETURN _count;
END $$;