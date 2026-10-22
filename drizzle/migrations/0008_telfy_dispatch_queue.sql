CREATE TABLE public.telfy_dispatch_config (id integer PRIMARY KEY DEFAULT 1 CHECK(id=1), token uuid NOT NULL DEFAULT gen_random_uuid());
GRANT ALL ON public.telfy_dispatch_config TO service_role;
ALTER TABLE public.telfy_dispatch_config ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.telfy_enqueue_due() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.telfy_settings; clock timestamp; day_key date; BEGIN
 FOR s IN SELECT * FROM telfy_settings WHERE enabled OR reminders_enabled LOOP
 clock:=now() AT TIME ZONE s.timezone; day_key:=clock::date;
 IF s.enabled AND extract(isodow FROM clock)::integer=ANY(s.days) AND clock>=day_key+s.hour*interval '1 hour'+s.minute*interval '1 minute' AND clock<day_key+s.hour*interval '1 hour'+s.minute*interval '1 minute'+interval '2 minutes' THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,due_at) VALUES(s.user_id,'joke:'||day_key,'joke',(day_key+s.hour*interval '1 hour'+s.minute*interval '1 minute') AT TIME ZONE s.timezone) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF;
 IF s.reminders_enabled THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,message,due_at)
 SELECT s.user_id,'reminder:'||r.id||':'||date_trunc('minute',now())::text,'reminder',left('Promemoria: '||r.title||coalesce('. '||r.description,''),1000),now()
 FROM reminders r WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.remind_at<=now() AND
 ((r.recurrence_type='once' AND r.remind_at>now()-interval '2 minutes') OR
 (r.recurrence_type<>'once' AND date_trunc('minute',r.remind_at AT TIME ZONE s.timezone)::time=date_trunc('minute',clock)::time AND
 (r.recurrence_type='daily' OR (r.recurrence_type='weekly' AND extract(dow FROM clock)::integer=ANY(coalesce(r.recurrence_days,ARRAY[extract(dow FROM r.remind_at AT TIME ZONE s.timezone)::integer]))) OR
 (r.recurrence_type='monthly' AND extract(day FROM clock)=extract(day FROM r.remind_at AT TIME ZONE s.timezone)) OR
 (r.recurrence_type='yearly' AND to_char(clock,'MM-DD')=to_char(r.remind_at AT TIME ZONE s.timezone,'MM-DD')))))
 AND NOT EXISTS(SELECT 1 FROM telfy_calls c WHERE c.user_id=s.user_id AND c.kind='reminder' AND c.occurrence_key LIKE 'reminder:'||r.id||':%' AND c.created_at>now()-interval '3 minutes')
 ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF;
 END LOOP;
 UPDATE telfy_calls SET status='missed' WHERE status='ringing' AND due_at<now()-interval '5 minutes';
 END $$;
REVOKE ALL ON FUNCTION public.telfy_enqueue_due() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_enqueue_due() TO service_role;