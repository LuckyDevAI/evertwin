CREATE TABLE public.telfy_push_queue (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), call_id uuid NOT NULL REFERENCES public.telfy_calls(id) ON DELETE CASCADE, user_id uuid NOT NULL, attempt integer NOT NULL, phase text NOT NULL CHECK(phase IN ('prealert','call')), scheduled_for timestamptz NOT NULL, state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','scheduled','failed','cancel_pending','cancelled')), attempts integer NOT NULL DEFAULT 0, message_id uuid, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(call_id,attempt,phase)
);
GRANT ALL ON public.telfy_push_queue TO service_role;
ALTER TABLE public.telfy_push_queue ENABLE ROW LEVEL SECURITY;
CREATE INDEX telfy_push_work_idx ON public.telfy_push_queue(state,scheduled_for);
CREATE FUNCTION public.telfy_invalidate_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.attempt<>OLD.attempt OR NEW.due_at<>OLD.due_at OR NEW.status IN ('cancelled','answered','completed','missed') THEN
 UPDATE telfy_push_queue SET state='cancel_pending',updated_at=now() WHERE call_id=NEW.id AND state NOT IN ('cancel_pending','cancelled');
 END IF; RETURN NEW; END $$;
CREATE TRIGGER telfy_invalidate_push AFTER UPDATE ON public.telfy_calls FOR EACH ROW EXECUTE FUNCTION public.telfy_invalidate_push();
CREATE FUNCTION public.telfy_invalidate_schedule() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF TG_TABLE_NAME='telfy_settings' THEN
 IF (NEW.enabled,NEW.days,NEW.hour,NEW.minute,NEW.timezone,NEW.reminders_enabled) IS DISTINCT FROM (OLD.enabled,OLD.days,OLD.hour,OLD.minute,OLD.timezone,OLD.reminders_enabled) THEN
 UPDATE telfy_calls SET status='cancelled' WHERE user_id=NEW.user_id AND due_at>now() AND status IN ('pending','snoozed','ringing') AND kind IN ('joke','reminder');
 END IF;
 ELSE
 UPDATE telfy_calls SET status='cancelled' WHERE user_id=OLD.user_id AND occurrence_key LIKE 'reminder:'||OLD.id||':%' AND due_at>now() AND status IN ('pending','snoozed','ringing');
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE TRIGGER telfy_settings_changed AFTER UPDATE ON public.telfy_settings FOR EACH ROW EXECUTE FUNCTION public.telfy_invalidate_schedule();
CREATE TRIGGER telfy_reminder_changed AFTER UPDATE OR DELETE ON public.reminders FOR EACH ROW EXECUTE FUNCTION public.telfy_invalidate_schedule();
CREATE FUNCTION public.telfy_enqueue_at(_clock timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.telfy_settings; local_day date; local_due timestamp; instant timestamptz; BEGIN
 FOR s IN SELECT * FROM telfy_settings WHERE enabled OR reminders_enabled LOOP
 FOR local_day IN SELECT ((_clock AT TIME ZONE s.timezone)::date+n) FROM generate_series(-1,1) n LOOP
 IF s.enabled AND extract(isodow FROM local_day)::integer=ANY(s.days) THEN
 local_due:=local_day+s.hour*interval '1 hour'+s.minute*interval '1 minute'; instant:=local_due AT TIME ZONE s.timezone;
 IF instant AT TIME ZONE s.timezone=local_due AND instant>_clock-interval '10 minutes' AND instant<=_clock+interval '20 minutes' THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,due_at,created_at) VALUES(s.user_id,'joke:'||local_day,'joke',instant,_clock) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF; END IF;
 IF s.reminders_enabled THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,message,due_at,created_at)
 SELECT s.user_id,'reminder:'||r.id||':'||l.local_due::date,'reminder',left('Promemoria: '||r.title||coalesce('. '||r.description,''),1000),d.instant,_clock
 FROM reminders r CROSS JOIN LATERAL (SELECT CASE WHEN r.recurrence_type='once' THEN r.remind_at AT TIME ZONE s.timezone ELSE local_day+(r.remind_at AT TIME ZONE s.timezone)::time END AS local_due) l CROSS JOIN LATERAL (SELECT l.local_due AT TIME ZONE s.timezone AS instant) d
 WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.remind_at<=d.instant AND d.instant AT TIME ZONE s.timezone=l.local_due AND d.instant>_clock-interval '10 minutes' AND d.instant<=_clock+interval '20 minutes'
 AND (r.recurrence_type='once' OR r.recurrence_type='daily' OR (r.recurrence_type='weekly' AND extract(dow FROM l.local_due)::integer=ANY(coalesce(r.recurrence_days,ARRAY[extract(dow FROM r.remind_at AT TIME ZONE s.timezone)::integer]))) OR (r.recurrence_type='monthly' AND extract(day FROM l.local_due)=extract(day FROM r.remind_at AT TIME ZONE s.timezone)) OR (r.recurrence_type='yearly' AND to_char(l.local_due,'MM-DD')=to_char(r.remind_at AT TIME ZONE s.timezone,'MM-DD')))
 ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF; END LOOP; END LOOP;
 UPDATE telfy_calls SET status='missed' WHERE status IN ('pending','ringing') AND due_at<_clock-interval '10 minutes';
 END $$;
REVOKE ALL ON FUNCTION public.telfy_enqueue_at(timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_enqueue_at(timestamptz) TO service_role;
CREATE OR REPLACE FUNCTION public.telfy_enqueue_due() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.telfy_enqueue_at(now()); END $$;