DO $$
DECLARE definition text; marker text := ' INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,lead_minutes,created_at)'; pos integer;
BEGIN
 definition := pg_get_functiondef('public.telfy_enqueue_at(timestamptz)'::regprocedure);
 pos := strpos(definition, marker);
 IF pos = 0 THEN RAISE EXCEPTION 'Prealert function segment missing'; END IF;
 definition := substr(definition,1,pos-1) || replace(substr(definition,pos),'s.','cfg.');
 definition := replace(definition,'JOIN public.telfy_settings s ON cfg.user_id=c.user_id','JOIN public.telfy_settings cfg ON cfg.user_id=c.user_id');
 EXECUTE definition;
END $$;