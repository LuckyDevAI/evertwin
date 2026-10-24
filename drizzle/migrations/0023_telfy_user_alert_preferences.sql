CREATE OR REPLACE FUNCTION public.telfy_valid_alert_preferences(_prefs jsonb) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT jsonb_typeof(_prefs)='object'
  AND (SELECT count(*) FROM jsonb_object_keys(_prefs))=7
  AND (SELECT bool_and(
    _prefs ? cat AND jsonb_typeof(_prefs->cat)='array' AND jsonb_array_length(_prefs->cat)<=3
    AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(_prefs->cat) v WHERE jsonb_typeof(v)<>'number' OR v::text !~ '^[0-9]+$' OR v::text::integer>CASE WHEN cat='calendar' THEN 1440 ELSE 1430 END OR v::text::integer%10<>0)
    AND (SELECT count(DISTINCT v) FROM jsonb_array_elements(_prefs->cat) v)=jsonb_array_length(_prefs->cat))
   FROM unnest(ARRAY['calendar','reminder','agenda','routine','alarm','timer','joke']) cat)
$$;
CREATE OR REPLACE FUNCTION public.telfy_alert_offsets(_prefs jsonb,_category text) RETURNS integer[] LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT coalesce(array_agg(v::integer),'{}') FROM jsonb_array_elements_text(_prefs->_category) v
$$;
ALTER TABLE public.telfy_settings ADD COLUMN alert_preferences jsonb NOT NULL DEFAULT '{"calendar":[120,10],"reminder":[10,0],"agenda":[10,0],"routine":[10],"alarm":[0],"timer":[0],"joke":[0]}'::jsonb CONSTRAINT telfy_settings_alert_preferences_check CHECK (public.telfy_valid_alert_preferences(alert_preferences));
COMMENT ON COLUMN public.telfy_settings.alert_preferences IS 'Up to three Telfy alert offsets in minutes per function category; 0 means at event time.';
ALTER TABLE public.telfy_calls DROP CONSTRAINT telfy_calls_lead_minutes_check;
ALTER TABLE public.telfy_calls ADD CONSTRAINT telfy_calls_lead_minutes_check CHECK (lead_minutes BETWEEN 0 AND 1440 AND lead_minutes%10=0);

CREATE OR REPLACE FUNCTION public.telfy_insert_alerts(_user uuid,_key text,_kind text,_message text,_instant timestamptz,_clock timestamptz,_offsets integer[],_timezone text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lead integer; label text;
BEGIN
 FOREACH lead IN ARRAY coalesce(_offsets,'{}'::integer[]) LOOP
  IF lead=0 THEN
   IF _instant>_clock-interval '10 minutes' THEN
    INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,lead_minutes,created_at)
    VALUES(_user,_key,_kind,_message,_instant,_instant,0,_clock) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
   END IF;
  ELSIF _instant-lead*interval '1 minute'>=_clock THEN
   label:=concat_ws(' ',CASE WHEN lead/60>0 THEN (lead/60)::text||CASE WHEN lead/60=1 THEN ' ora' ELSE ' ore' END END,CASE WHEN lead%60>0 THEN (lead%60)::text||' minuti' END);
   INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,lead_minutes,created_at)
   VALUES(_user,_key||':prealert:'||lead,'reminder',btrim('Preavviso di '||label||'. Evento il '||to_char(_instant AT TIME ZONE _timezone,'DD/MM/YYYY HH24:MI')||'. '||coalesce(_message,'Battuta del giorno.')),_instant-lead*interval '1 minute',_instant,lead,_clock)
   ON CONFLICT(user_id,occurrence_key) DO NOTHING;
  END IF;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.telfy_insert_alerts(uuid,text,text,text,timestamptz,timestamptz,integer[],text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_insert_alerts(uuid,text,text,text,timestamptz,timestamptz,integer[],text) TO service_role;

CREATE OR REPLACE FUNCTION public.telfy_enqueue_at(_clock timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.telfy_settings; local_day date; local_due timestamp; instant timestamptz; item record;
BEGIN
 FOR s IN SELECT * FROM public.telfy_settings WHERE enabled OR reminders_enabled LOOP
  FOR local_day IN SELECT ((_clock AT TIME ZONE s.timezone)::date+n) FROM generate_series(-1,2) n LOOP
   IF s.enabled AND extract(isodow FROM local_day)::integer=ANY(s.days) THEN
    local_due:=local_day+s.hour*interval '1 hour'+s.minute*interval '1 minute'; instant:=local_due AT TIME ZONE s.timezone;
    IF instant AT TIME ZONE s.timezone=local_due AND instant>_clock-interval '10 minutes' AND instant<=_clock+interval '24 hours 20 minutes' THEN
     PERFORM public.telfy_insert_alerts(s.user_id,'joke:'||local_day,'joke',NULL,instant,_clock,public.telfy_alert_offsets(s.alert_preferences,'joke'),s.timezone);
    END IF;
   END IF;
   IF s.reminders_enabled THEN
    FOR item IN
     SELECT r.id,l.local_due,d.instant,'Promemoria: '||r.title||coalesce('. '||r.description,'') message
     FROM public.reminders r
     CROSS JOIN LATERAL (SELECT CASE WHEN r.recurrence_type='once' THEN r.remind_at AT TIME ZONE s.timezone ELSE local_day+(r.remind_at AT TIME ZONE s.timezone)::time END AS local_due) l
     CROSS JOIN LATERAL (SELECT CASE WHEN r.recurrence_type='once' THEN r.remind_at ELSE l.local_due AT TIME ZONE s.timezone END AS instant) d
     WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.remind_at<=d.instant
      AND d.instant AT TIME ZONE s.timezone=l.local_due AND d.instant>_clock-interval '10 minutes' AND d.instant<=_clock+interval '24 hours 20 minutes'
      AND (r.recurrence_type='once' OR r.recurrence_type='daily' OR (r.recurrence_type='weekly' AND extract(dow FROM l.local_due)::integer=ANY(coalesce(r.recurrence_days,ARRAY[extract(dow FROM r.remind_at AT TIME ZONE s.timezone)::integer]))) OR (r.recurrence_type='monthly' AND extract(day FROM l.local_due)=extract(day FROM r.remind_at AT TIME ZONE s.timezone)) OR (r.recurrence_type='yearly' AND to_char(l.local_due,'MM-DD')=to_char(r.remind_at AT TIME ZONE s.timezone,'MM-DD')))
    LOOP
     PERFORM public.telfy_insert_alerts(s.user_id,'reminder:'||item.id||':'||item.local_due::date,'reminder',item.message,item.instant,_clock,public.telfy_alert_offsets(s.alert_preferences,'reminder'),s.timezone);
    END LOOP;
   END IF;
  END LOOP;
 END LOOP;
 UPDATE public.telfy_calls SET status='missed' WHERE status IN ('pending','ringing','snoozed') AND ((lead_minutes>0 AND due_at<=_clock-interval '9 seconds') OR (lead_minutes=0 AND due_at<_clock-interval '10 minutes'));
END $$;
REVOKE ALL ON FUNCTION public.telfy_enqueue_at(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_enqueue_at(timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.telfy_enqueue_functions_at(_clock timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.telfy_settings; local_day date; item record; local_due timestamp; instant timestamptz;
BEGIN
 FOR s IN SELECT * FROM public.telfy_settings WHERE reminders_enabled LOOP
  FOR item IN SELECT t.id,t.remind_at,'Agenda AI: '||t.title message FROM public.todos t
   WHERE t.user_id=s.user_id AND NOT t.done AND NOT coalesce(t.is_deleted,false) AND t.remind_at>_clock-interval '10 minutes' AND t.remind_at<=_clock+interval '24 hours 20 minutes' LOOP
   PERFORM public.telfy_insert_alerts(s.user_id,'agenda:'||item.id||':'||extract(epoch FROM item.remind_at)::text,'reminder',item.message,item.remind_at,_clock,public.telfy_alert_offsets(s.alert_preferences,'agenda'),s.timezone);
  END LOOP;
  FOR item IN SELECT e.id,e.source,e.due_at,e.message FROM public.telfy_function_events e
   LEFT JOIN public.calendar_connections cc ON cc.id=e.connection_id AND cc.user_id=e.user_id
   WHERE e.user_id=s.user_id AND e.active AND (e.source='timer' OR cc.is_active) AND e.due_at>_clock-interval '10 minutes' AND e.due_at<=_clock+interval '24 hours 20 minutes' LOOP
   PERFORM public.telfy_insert_alerts(s.user_id,'function:'||item.id||':'||extract(epoch FROM item.due_at)::text,'reminder',item.message,item.due_at,_clock,public.telfy_alert_offsets(s.alert_preferences,item.source),s.timezone);
  END LOOP;
  FOR local_day IN SELECT ((_clock AT TIME ZONE s.timezone)::date+n) FROM generate_series(-1,2) n LOOP
   FOR item IN
    SELECT a.id,'alarm'::text source,a.alarm_time moment,a.days_of_week days,'Sveglia: '||a.title message FROM public.alarms a WHERE a.user_id=s.user_id AND a.is_active AND NOT coalesce(a.is_deleted,false)
    UNION ALL
    SELECT r.id,'routine',r.trigger_time,r.days_of_week,'Routine: '||r.title||coalesce('. '||r.description,'')||coalesce('. '||(SELECT string_agg(step->>'title', '. ' ORDER BY ord) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r.steps)='array' THEN r.steps ELSE '[]'::jsonb END) WITH ORDINALITY AS steps(step,ord)), '') FROM public.routines r WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.trigger_time IS NOT NULL
   LOOP
    local_due:=local_day+item.moment; instant:=local_due AT TIME ZONE s.timezone;
    IF extract(dow FROM local_day)::integer=ANY(item.days) AND instant AT TIME ZONE s.timezone=local_due AND instant>_clock-interval '10 minutes' AND instant<=_clock+interval '24 hours 20 minutes' THEN
     PERFORM public.telfy_insert_alerts(s.user_id,item.source||':'||item.id||':'||local_day,'reminder',item.message,instant,_clock,public.telfy_alert_offsets(s.alert_preferences,item.source),s.timezone);
    END IF;
   END LOOP;
  END LOOP;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.telfy_enqueue_functions_at(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_enqueue_functions_at(timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.telfy_invalidate_schedule() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_TABLE_NAME='telfy_settings' THEN
  IF (NEW.enabled,NEW.days,NEW.hour,NEW.minute,NEW.timezone,NEW.reminders_enabled,NEW.alert_preferences) IS DISTINCT FROM (OLD.enabled,OLD.days,OLD.hour,OLD.minute,OLD.timezone,OLD.reminders_enabled,OLD.alert_preferences) THEN
   UPDATE public.telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id
   WHERE user_id=NEW.user_id AND status IN ('pending','snoozed','ringing') AND kind IN ('joke','reminder');
  END IF;
 ELSE
  IF TG_OP='DELETE' THEN
   UPDATE public.telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id
   WHERE user_id=OLD.user_id AND occurrence_key LIKE 'reminder:'||OLD.id||':%' AND due_at>now() AND status IN ('pending','snoozed','ringing');
  ELSIF (NEW.user_id,NEW.title,NEW.description,NEW.remind_at,NEW.recurrence_type,NEW.recurrence_days,NEW.is_active,NEW.is_deleted) IS DISTINCT FROM (OLD.user_id,OLD.title,OLD.description,OLD.remind_at,OLD.recurrence_type,OLD.recurrence_days,OLD.is_active,OLD.is_deleted) THEN
   UPDATE public.telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id
   WHERE user_id=OLD.user_id AND occurrence_key LIKE 'reminder:'||OLD.id||':%' AND due_at>now() AND status IN ('pending','snoozed','ringing');
  END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;