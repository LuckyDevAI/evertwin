ALTER TABLE public.telfy_function_events ADD CONSTRAINT telfy_function_events_user_profile_fkey FOREIGN KEY(user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;
CREATE OR REPLACE FUNCTION public.telfy_enqueue_at(_clock timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.telfy_settings; local_day date; local_due timestamp; instant timestamptz;
BEGIN
 FOR s IN SELECT * FROM public.telfy_settings WHERE enabled OR reminders_enabled LOOP
  FOR local_day IN SELECT ((_clock AT TIME ZONE s.timezone)::date+n) FROM generate_series(-1,2) n LOOP
   IF s.enabled AND extract(isodow FROM local_day)::integer=ANY(s.days) THEN
    local_due:=local_day+s.hour*interval '1 hour'+s.minute*interval '1 minute'; instant:=local_due AT TIME ZONE s.timezone;
    IF instant AT TIME ZONE s.timezone=local_due AND instant>_clock-interval '10 minutes' AND instant<=_clock+interval '24 hours 20 minutes' THEN
     INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,due_at,event_due_at,created_at) VALUES(s.user_id,'joke:'||local_day,'joke',instant,instant,_clock) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
    END IF;
   END IF;
   IF s.reminders_enabled THEN
    INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,created_at)
    SELECT s.user_id,'reminder:'||r.id||':'||l.local_due::date,'reminder','Promemoria: '||r.title||coalesce('. '||r.description,''),d.instant,d.instant,_clock
    FROM public.reminders r
    CROSS JOIN LATERAL (SELECT CASE WHEN r.recurrence_type='once' THEN r.remind_at AT TIME ZONE s.timezone ELSE local_day+(r.remind_at AT TIME ZONE s.timezone)::time END AS local_due) l
    CROSS JOIN LATERAL (SELECT l.local_due AT TIME ZONE s.timezone AS instant) d
    WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.remind_at<=d.instant
     AND d.instant AT TIME ZONE s.timezone=l.local_due AND d.instant>_clock-interval '10 minutes' AND d.instant<=_clock+interval '24 hours 20 minutes'
     AND (r.recurrence_type='once' OR r.recurrence_type='daily' OR (r.recurrence_type='weekly' AND extract(dow FROM l.local_due)::integer=ANY(coalesce(r.recurrence_days,ARRAY[extract(dow FROM r.remind_at AT TIME ZONE s.timezone)::integer]))) OR (r.recurrence_type='monthly' AND extract(day FROM l.local_due)=extract(day FROM r.remind_at AT TIME ZONE s.timezone)) OR (r.recurrence_type='yearly' AND to_char(l.local_due,'MM-DD')=to_char(r.remind_at AT TIME ZONE s.timezone,'MM-DD')))
    ON CONFLICT(user_id,occurrence_key) DO NOTHING;
   END IF;
  END LOOP;
 END LOOP;
 INSERT INTO public.telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,lead_minutes,created_at)
 SELECT c.user_id,c.occurrence_key||':prealert:'||lead.minutes,'reminder',
  btrim('Preavviso di '||CASE lead.minutes WHEN 1440 THEN '24 ore' WHEN 120 THEN '2 ore' ELSE '10 minuti' END||'. Evento il '||to_char(c.due_at AT TIME ZONE cfg.timezone,'DD/MM/YYYY HH24:MI')||'. '||coalesce(c.message,'Battuta del giorno.')),
  c.due_at-lead.minutes*interval '1 minute',c.due_at,lead.minutes,_clock
 FROM public.telfy_calls c JOIN public.telfy_settings cfg ON cfg.user_id=c.user_id CROSS JOIN (VALUES(1440),(120),(10)) lead(minutes)
 WHERE c.lead_minutes=0 AND c.attempt=0 AND c.kind IN ('joke','reminder') AND c.status IN ('pending','ringing') AND c.due_at>_clock AND c.due_at<=_clock+interval '24 hours 20 minutes'
  AND ((c.kind='joke' AND cfg.enabled) OR (c.kind='reminder' AND cfg.reminders_enabled)) AND c.due_at-lead.minutes*interval '1 minute'>=_clock
 ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 UPDATE public.telfy_calls SET status='missed' WHERE status IN ('pending','ringing','snoozed') AND ((lead_minutes>0 AND due_at<=_clock-interval '9 seconds') OR (lead_minutes=0 AND due_at<_clock-interval '10 minutes'));
END $$;
CREATE OR REPLACE FUNCTION public.telfy_disable_function_alerts() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF OLD.reminders_enabled AND NOT NEW.reminders_enabled THEN UPDATE public.telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id WHERE user_id=NEW.user_id AND kind='reminder' AND status IN ('pending','ringing','snoozed'); END IF; RETURN NEW;
END $$;
CREATE TRIGGER telfy_disable_function_alerts AFTER UPDATE ON public.telfy_settings FOR EACH ROW EXECUTE FUNCTION public.telfy_disable_function_alerts();
REVOKE ALL ON FUNCTION public.telfy_disable_function_alerts() FROM PUBLIC,anon,authenticated;