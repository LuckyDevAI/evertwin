DO $$
DECLARE definition text; marker text := 'SELECT l.local_due AT TIME ZONE s.timezone AS instant';
BEGIN
 definition := pg_get_functiondef('public.telfy_enqueue_at(timestamptz)'::regprocedure);
 IF strpos(definition,marker)=0 THEN RAISE EXCEPTION 'Reminder instant segment missing'; END IF;
 definition := replace(definition,marker,'SELECT CASE WHEN r.recurrence_type=''once'' THEN r.remind_at ELSE l.local_due AT TIME ZONE s.timezone END AS instant');
 EXECUTE definition;
END $$;