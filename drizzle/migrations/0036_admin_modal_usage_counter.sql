CREATE INDEX IF NOT EXISTS openvoice_usage_created_idx ON public.openvoice_usage(created_at);
CREATE OR REPLACE FUNCTION public.admin_modal_usage()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT jsonb_build_object('requests',count(*),'successes',count(*) FILTER (WHERE success),'errors',count(*) FILTER (WHERE NOT success),'characters',coalesce(sum(characters),0),'today_requests',count(*) FILTER (WHERE created_at >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),'today_characters',coalesce(sum(characters) FILTER (WHERE created_at >= date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),0),'month_start',date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') INTO result FROM public.openvoice_usage WHERE created_at >= date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_modal_usage() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_modal_usage() TO authenticated;