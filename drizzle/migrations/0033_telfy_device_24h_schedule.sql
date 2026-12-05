DO $migration$
DECLARE definition text;
BEGIN
 definition := pg_get_functiondef('public.telfy_enqueue_at(timestamptz)'::regprocedure);
 definition := replace(definition, 'public.telfy_enqueue_at(_clock timestamp with time zone)', 'public.telfy_device_enqueue_at(_clock timestamp with time zone, _user uuid)');
 definition := replace(definition, 'WHERE enabled OR reminders_enabled', 'WHERE user_id=_user AND (enabled OR reminders_enabled)');
 definition := replace(definition, 'generate_series(-1,2)', 'generate_series(-1,3)');
 definition := replace(definition, '24 hours 20 minutes', '48 hours');
 definition := replace(definition, 'SET status=''missed'' WHERE status', 'SET status=''missed'' WHERE user_id=_user AND status');
 IF definition !~ 'telfy_device_enqueue_at' OR definition !~ 'WHERE user_id=_user AND \(enabled OR reminders_enabled\)' THEN RAISE EXCEPTION 'Unexpected Telfy generator definition'; END IF;
 EXECUTE definition;
 definition := pg_get_functiondef('public.telfy_enqueue_functions_at(timestamptz)'::regprocedure);
 definition := replace(definition, 'public.telfy_enqueue_functions_at(_clock timestamp with time zone)', 'public.telfy_device_enqueue_functions_at(_clock timestamp with time zone, _user uuid)');
 definition := replace(definition, 'WHERE reminders_enabled LOOP', 'WHERE user_id=_user AND reminders_enabled LOOP');
 definition := replace(definition, 'generate_series(-1,2)', 'generate_series(-1,3)');
 definition := replace(definition, '24 hours 20 minutes', '48 hours');
 IF definition !~ 'telfy_device_enqueue_functions_at' OR definition !~ 'WHERE user_id=_user AND reminders_enabled LOOP' THEN RAISE EXCEPTION 'Unexpected Telfy function generator definition'; END IF;
 EXECUTE definition;
END $migration$;
REVOKE ALL ON FUNCTION public.telfy_device_enqueue_at(timestamptz,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_device_enqueue_at(timestamptz,uuid) TO service_role;
REVOKE ALL ON FUNCTION public.telfy_device_enqueue_functions_at(timestamptz,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_device_enqueue_functions_at(timestamptz,uuid) TO service_role;
CREATE FUNCTION public.telfy_device_schedule(_user uuid) RETURNS SETOF public.telfy_calls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE clock timestamptz := now();
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('telfy-device:'||_user::text,0));
 PERFORM public.telfy_device_enqueue_at(clock,_user);
 PERFORM public.telfy_device_enqueue_functions_at(clock,_user);
 RETURN QUERY SELECT c.* FROM public.telfy_calls c WHERE c.user_id=_user AND c.status IN ('pending','ringing','snoozed') AND c.due_at>=clock-interval '2 minutes' AND c.due_at<=clock+interval '24 hours' ORDER BY c.due_at,c.id;
END $$;
REVOKE ALL ON FUNCTION public.telfy_device_schedule(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_device_schedule(uuid) TO service_role;