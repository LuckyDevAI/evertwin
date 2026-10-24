ALTER TABLE public.todos ADD COLUMN remind_at timestamptz;
COMMENT ON COLUMN public.todos.remind_at IS 'Optional explicit Telfy alert instant; unscheduled tasks never trigger calls.';
CREATE TABLE public.telfy_function_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, source text NOT NULL CHECK(source IN ('calendar','timer')), source_id text NOT NULL CHECK(length(source_id) BETWEEN 1 AND 1500), connection_id uuid REFERENCES public.calendar_connections(id) ON DELETE CASCADE, due_at timestamptz NOT NULL, message text NOT NULL CHECK(length(message) BETWEEN 1 AND 20000), active boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,source,source_id), CHECK((source='calendar' AND connection_id IS NOT NULL) OR (source='timer' AND connection_id IS NULL))
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.telfy_function_events TO authenticated;
GRANT ALL ON public.telfy_function_events TO service_role;
ALTER TABLE public.telfy_function_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own function alerts" ON public.telfy_function_events FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY "Create own timer alerts" ON public.telfy_function_events FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND source='timer');
CREATE POLICY "Update own timer alerts" ON public.telfy_function_events FOR UPDATE TO authenticated USING(user_id=auth.uid() AND source='timer') WITH CHECK(user_id=auth.uid() AND source='timer');
CREATE POLICY "Delete own timer alerts" ON public.telfy_function_events FOR DELETE TO authenticated USING(user_id=auth.uid() AND source='timer');
CREATE INDEX telfy_function_due_idx ON public.telfy_function_events(user_id,due_at) WHERE active;
CREATE OR REPLACE FUNCTION public.telfy_enqueue_functions_at(_clock timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.telfy_settings; local_day date; item record; local_due timestamp; instant timestamptz;
BEGIN
 FOR s IN SELECT * FROM public.telfy_settings WHERE reminders_enabled LOOP
  INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,created_at)
  SELECT s.user_id,'agenda:'||t.id||':'||extract(epoch FROM t.remind_at)::text,'reminder','Agenda AI: '||t.title,t.remind_at,t.remind_at,_clock FROM public.todos t
  WHERE t.user_id=s.user_id AND NOT t.done AND NOT coalesce(t.is_deleted,false) AND t.remind_at>_clock-interval '10 minutes' AND t.remind_at<=_clock+interval '24 hours 20 minutes'
  ON CONFLICT(user_id,occurrence_key) DO NOTHING;
  INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,created_at)
  SELECT s.user_id,'function:'||e.id||':'||extract(epoch FROM e.due_at)::text,'reminder',e.message,e.due_at,e.due_at,_clock FROM public.telfy_function_events e
  LEFT JOIN public.calendar_connections cc ON cc.id=e.connection_id AND cc.user_id=e.user_id
  WHERE e.user_id=s.user_id AND e.active AND (e.source='timer' OR cc.is_active) AND e.due_at>_clock-interval '10 minutes' AND e.due_at<=_clock+interval '24 hours 20 minutes'
  ON CONFLICT(user_id,occurrence_key) DO NOTHING;
  FOR local_day IN SELECT ((_clock AT TIME ZONE s.timezone)::date+n) FROM generate_series(-1,2) n LOOP
   FOR item IN
    SELECT a.id,'alarm'::text source,a.alarm_time moment,a.days_of_week days,'Sveglia: '||a.title message FROM public.alarms a WHERE a.user_id=s.user_id AND a.is_active AND NOT coalesce(a.is_deleted,false)
    UNION ALL
    SELECT r.id,'routine',r.trigger_time,r.days_of_week,'Routine: '||r.title||coalesce('. '||r.description,'')||coalesce('. '||(SELECT string_agg(step->>'title', '. ' ORDER BY ord) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r.steps)='array' THEN r.steps ELSE '[]'::jsonb END) WITH ORDINALITY AS steps(step,ord)), '') FROM public.routines r WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.trigger_time IS NOT NULL
   LOOP
    local_due:=local_day+item.moment; instant:=local_due AT TIME ZONE s.timezone;
    IF extract(dow FROM local_day)::integer=ANY(item.days) AND instant AT TIME ZONE s.timezone=local_due AND instant>_clock-interval '10 minutes' AND instant<=_clock+interval '24 hours 20 minutes' THEN
     INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,created_at) VALUES(s.user_id,item.source||':'||item.id||':'||local_day,'reminder',item.message,instant,instant,_clock) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
    END IF;
   END LOOP;
  END LOOP;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.telfy_enqueue_functions_at(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_enqueue_functions_at(timestamptz) TO service_role;
CREATE OR REPLACE FUNCTION public.telfy_enqueue_due() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.telfy_enqueue_functions_at(now());
 PERFORM public.telfy_enqueue_at(now());
END $$;
CREATE OR REPLACE FUNCTION public.telfy_function_invalidate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE prefix text;
BEGIN
 IF TG_OP='UPDATE' AND to_jsonb(NEW)-ARRAY['updated_at','last_synced_at'] = to_jsonb(OLD)-ARRAY['updated_at','last_synced_at'] THEN RETURN NEW; END IF;
 prefix:=CASE TG_TABLE_NAME WHEN 'todos' THEN 'agenda' WHEN 'routines' THEN 'routine' WHEN 'alarms' THEN 'alarm' ELSE 'function' END;
 UPDATE public.telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id
 WHERE user_id=OLD.user_id AND occurrence_key LIKE prefix||':'||OLD.id||':%' AND status IN ('pending','ringing','snoozed');
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
CREATE TRIGGER telfy_agenda_changed AFTER UPDATE OR DELETE ON public.todos FOR EACH ROW EXECUTE FUNCTION public.telfy_function_invalidate();
CREATE TRIGGER telfy_routine_changed AFTER UPDATE OR DELETE ON public.routines FOR EACH ROW EXECUTE FUNCTION public.telfy_function_invalidate();
CREATE TRIGGER telfy_alarm_changed AFTER UPDATE OR DELETE ON public.alarms FOR EACH ROW EXECUTE FUNCTION public.telfy_function_invalidate();
CREATE TRIGGER telfy_function_event_changed AFTER UPDATE OR DELETE ON public.telfy_function_events FOR EACH ROW EXECUTE FUNCTION public.telfy_function_invalidate();
CREATE TRIGGER telfy_agenda_wake AFTER INSERT OR UPDATE OR DELETE ON public.todos FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE TRIGGER telfy_routine_wake AFTER INSERT OR UPDATE OR DELETE ON public.routines FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE TRIGGER telfy_alarm_wake AFTER INSERT OR UPDATE OR DELETE ON public.alarms FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE TRIGGER telfy_function_event_wake AFTER INSERT OR UPDATE OR DELETE ON public.telfy_function_events FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE OR REPLACE FUNCTION public.telfy_reconcile_calendar(_user_id uuid,_connection_id uuid,_events jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.calendar_connections WHERE id=_connection_id AND user_id=_user_id AND is_active) THEN RAISE EXCEPTION 'Connection unavailable'; END IF;
 IF jsonb_typeof(_events)<>'array' OR jsonb_array_length(_events)>2000 THEN RAISE EXCEPTION 'Invalid events'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_connection_id::text,0));
 UPDATE public.telfy_function_events e SET active=false,updated_at=now() WHERE e.user_id=_user_id AND e.connection_id=_connection_id AND e.active AND e.due_at>=now()-interval '10 minutes' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(_events) v WHERE v->>'source_id'=e.source_id);
 INSERT INTO public.telfy_function_events(user_id,source,source_id,connection_id,due_at,message)
 SELECT _user_id,'calendar',v->>'source_id',_connection_id,(v->>'due_at')::timestamptz,v->>'message' FROM jsonb_array_elements(_events) v
 ON CONFLICT(user_id,source,source_id) DO UPDATE SET due_at=EXCLUDED.due_at,message=EXCLUDED.message,active=true,updated_at=now()
 WHERE (telfy_function_events.due_at,telfy_function_events.message,telfy_function_events.active) IS DISTINCT FROM (EXCLUDED.due_at,EXCLUDED.message,true);
 UPDATE public.calendar_connections SET last_synced_at=now() WHERE id=_connection_id AND user_id=_user_id;
END $$;
REVOKE ALL ON FUNCTION public.telfy_reconcile_calendar(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_reconcile_calendar(uuid,uuid,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.telfy_connection_invalidate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF (NEW.is_active,NEW.calendar_url,NEW.username,NEW.password) IS DISTINCT FROM (OLD.is_active,OLD.calendar_url,OLD.username,OLD.password) THEN
 UPDATE public.telfy_function_events SET active=false,updated_at=now() WHERE connection_id=OLD.id AND user_id=OLD.user_id AND active;
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER telfy_connection_changed AFTER UPDATE ON public.calendar_connections FOR EACH ROW EXECUTE FUNCTION public.telfy_connection_invalidate();