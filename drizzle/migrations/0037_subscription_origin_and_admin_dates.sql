ALTER TABLE public.subscriptions ADD COLUMN source text NOT NULL DEFAULT 'unknown', ADD COLUMN paid_at timestamptz, ADD COLUMN admin_action_at timestamptz, ADD COLUMN admin_action_by uuid;
COMMENT ON COLUMN public.subscriptions.paid_at IS 'Documented production store payment only; never inferred from activation or admin edits.';
CREATE OR REPLACE FUNCTION public.stamp_subscription_admin_action() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND (select public.has_role((select auth.uid()), 'admin')) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.source := 'admin'; NEW.paid_at := NULL;
      NEW.admin_action_at := now(); NEW.admin_action_by := (select auth.uid());
    ELSIF NEW.plan IS DISTINCT FROM OLD.plan OR NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.expires_at IS DISTINCT FROM OLD.expires_at OR NEW.storage_limit_gb IS DISTINCT FROM OLD.storage_limit_gb OR NEW.price_yearly IS DISTINCT FROM OLD.price_yearly THEN
      NEW.source := 'admin'; NEW.paid_at := OLD.paid_at;
      NEW.admin_action_at := now(); NEW.admin_action_by := (select auth.uid());
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER subscriptions_stamp_admin_action BEFORE INSERT OR UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.stamp_subscription_admin_action();
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email) VALUES (NEW.id, NEW.email);
  INSERT INTO public.subscriptions (user_id, plan, storage_limit_gb, price_yearly, starts_at, expires_at, source)
  VALUES (NEW.id, 'free', 1, 0, now(), now() + interval '7 days', 'trial');
  RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.admin_get_subscription_details() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF (select auth.uid()) IS NULL OR NOT (select public.has_role((select auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Access denied: admin role required'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(a) || jsonb_build_object('source', s.source, 'paid_at', s.paid_at, 'admin_action_at', s.admin_action_at, 'admin_action_by', s.admin_action_by)), '[]'::jsonb) INTO result
  FROM public.admin_get_subscriptions() a LEFT JOIN public.subscriptions s ON s.id = a.subscription_id;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_get_subscription_details() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_subscription_details() TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_update_subscription_dates(_subscription_id uuid, _starts_at timestamptz, _expires_at timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE current_plan text;
BEGIN
  IF (select auth.uid()) IS NULL OR NOT (select public.has_role((select auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Access denied: admin role required'; END IF;
  SELECT plan INTO current_plan FROM public.subscriptions WHERE id = _subscription_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Subscription not found'; END IF;
  IF _starts_at IS NULL OR _expires_at IS NULL OR (_expires_at < _starts_at AND current_plan <> 'frozen') THEN RAISE EXCEPTION 'Invalid subscription dates'; END IF;
  UPDATE public.subscriptions SET starts_at = _starts_at, expires_at = _expires_at, source = 'admin', admin_action_at = now(), admin_action_by = (select auth.uid()), updated_at = now() WHERE id = _subscription_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_update_subscription_dates(uuid,timestamptz,timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_subscription_dates(uuid,timestamptz,timestamptz) TO authenticated;