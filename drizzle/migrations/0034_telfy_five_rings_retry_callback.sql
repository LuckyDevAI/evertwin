CREATE OR REPLACE FUNCTION public.telfy_invalidate_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.attempt<>OLD.attempt OR NEW.due_at<>OLD.due_at OR (NEW.status<>OLD.status AND NEW.status IN ('cancelled','answered','completed','missed')) THEN
 UPDATE public.telfy_push_queue SET state='cancel_pending',updated_at=now() WHERE call_id=NEW.id AND state NOT IN ('cancel_pending','cancelled');
 END IF; RETURN NEW; END $$;

CREATE OR REPLACE FUNCTION public.telfy_transition(_user_id uuid,_id uuid,_action text) RETURNS public.telfy_calls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result public.telfy_calls; previous public.telfy_calls;
BEGIN
 SELECT * INTO previous FROM public.telfy_calls WHERE id=_id AND user_id=_user_id FOR UPDATE;
 IF previous.id IS NULL THEN RAISE EXCEPTION 'Call unavailable'; END IF;
 IF _action='answer' THEN
 UPDATE public.telfy_calls SET status='answered',answered_at=now() WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now() RETURNING * INTO result;
 ELSIF _action='snooze' OR (_action='miss' AND previous.attempt=0) THEN
 UPDATE public.telfy_calls SET status='snoozed',due_at=now()+interval '10 minutes',attempt=attempt+1,push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now() AND (_action='snooze' OR status<>'missed') RETURNING * INTO result;
 ELSIF _action='complete' THEN
 UPDATE public.telfy_calls SET status='completed',completed_at=now() WHERE id=_id AND user_id=_user_id AND status='answered' RETURNING * INTO result;
 ELSIF _action='miss' THEN
 UPDATE public.telfy_calls SET status='missed',attempt=attempt+1 WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed') AND due_at<=now() RETURNING * INTO result;
 ELSE RAISE EXCEPTION 'Invalid action'; END IF;
 IF result.id IS NULL THEN RAISE EXCEPTION 'Call unavailable'; END IF;
 IF result.status='missed' THEN
 INSERT INTO public.telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for) VALUES(result.id,result.user_id,result.attempt,'call',now()) ON CONFLICT(call_id,attempt,phase) DO NOTHING;
 END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.telfy_transition(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_transition(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.telfy_expire_calls(_clock timestamptz,_user uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 UPDATE public.telfy_calls SET status='snoozed',attempt=1,due_at=due_at+interval '10 minutes 15 seconds',push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL WHERE (_user IS NULL OR user_id=_user) AND status IN ('pending','ringing','snoozed') AND attempt=0 AND due_at<=_clock-interval '15 seconds';
 WITH finished AS (
 UPDATE public.telfy_calls SET status='missed',attempt=attempt+1 WHERE (_user IS NULL OR user_id=_user) AND status IN ('pending','ringing','snoozed') AND attempt>=1 AND due_at<=_clock-interval '15 seconds' RETURNING id,user_id,attempt
 ) INSERT INTO public.telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for) SELECT id,user_id,attempt,'call',_clock FROM finished ON CONFLICT(call_id,attempt,phase) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.telfy_expire_calls(timestamptz,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_expire_calls(timestamptz,uuid) TO service_role;

DO $$ DECLARE signature text; definition text; before_expiry text; BEGIN
 FOREACH signature IN ARRAY ARRAY['public.telfy_enqueue_at(timestamptz)','public.telfy_device_enqueue_at(timestamptz,uuid)'] LOOP
 definition:=pg_get_functiondef(signature::regprocedure);
 before_expiry:=CASE WHEN signature LIKE '%device%' THEN 'UPDATE public.telfy_calls SET status=''missed'' WHERE user_id=_user AND status IN (''pending'',''ringing'',''snoozed'') AND ((lead_minutes>0 AND due_at<=_clock-interval ''9 seconds'') OR (lead_minutes=0 AND due_at<_clock-interval ''10 minutes''));' ELSE 'UPDATE public.telfy_calls SET status=''missed'' WHERE status IN (''pending'',''ringing'',''snoozed'') AND ((lead_minutes>0 AND due_at<=_clock-interval ''9 seconds'') OR (lead_minutes=0 AND due_at<_clock-interval ''10 minutes''));' END;
 IF position(before_expiry IN definition)=0 THEN RAISE EXCEPTION 'Telfy expiry definition mismatch: %',signature; END IF;
 definition:=replace(definition,before_expiry,CASE WHEN signature LIKE '%device%' THEN 'PERFORM public.telfy_expire_calls(_clock,_user);' ELSE 'PERFORM public.telfy_expire_calls(_clock);' END);
 EXECUTE definition;
 END LOOP;
END $$;