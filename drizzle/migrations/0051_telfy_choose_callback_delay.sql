DROP FUNCTION public.telfy_transition(uuid,uuid,text);
CREATE FUNCTION public.telfy_transition(_user_id uuid,_id uuid,_action text,_minutes integer DEFAULT NULL) RETURNS public.telfy_calls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result public.telfy_calls; previous public.telfy_calls;
BEGIN
 IF _minutes IS NOT NULL AND (_action<>'snooze' OR _minutes NOT IN (10,20,30,40,50,60,180,360,720)) THEN RAISE EXCEPTION 'Invalid delay'; END IF;
 SELECT * INTO previous FROM public.telfy_calls WHERE id=_id AND user_id=_user_id FOR UPDATE;
 IF previous.id IS NULL THEN RAISE EXCEPTION 'Call unavailable'; END IF;
 IF _action='answer' THEN
 UPDATE public.telfy_calls SET status='answered',answered_at=now() WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now() RETURNING * INTO result;
 ELSIF _action='snooze' OR (_action='miss' AND previous.attempt=0) THEN
 -- An explicit choice also replaces the automatic retry that may start while the user is choosing.
 UPDATE public.telfy_calls SET status='snoozed',due_at=now()+coalesce(_minutes,10)*interval '1 minute',attempt=attempt+1,push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND (due_at<=now() OR (_minutes IS NOT NULL AND status='snoozed')) AND (_action='snooze' OR status<>'missed') RETURNING * INTO result;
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
REVOKE ALL ON FUNCTION public.telfy_transition(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_transition(uuid,uuid,text,integer) TO service_role;
NOTIFY pgrst, 'reload schema';