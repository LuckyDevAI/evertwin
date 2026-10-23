CREATE OR REPLACE FUNCTION public.telfy_transition(_user_id uuid,_id uuid,_action text)
RETURNS public.telfy_calls
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE result public.telfy_calls;
BEGIN
 IF _action='answer' THEN
  UPDATE public.telfy_calls SET status='answered',answered_at=now()
  WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now()
  RETURNING * INTO result;
 ELSIF _action='snooze' THEN
  UPDATE public.telfy_calls SET status='snoozed',due_at=now()+interval '20 minutes',attempt=attempt+1,push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL
  WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now()
  RETURNING * INTO result;
 ELSIF _action='complete' THEN
  UPDATE public.telfy_calls SET status='completed',completed_at=now()
  WHERE id=_id AND user_id=_user_id AND status='answered'
  RETURNING * INTO result;
 ELSIF _action='miss' THEN
  UPDATE public.telfy_calls SET status='missed'
  WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed') AND due_at<=now()
  RETURNING * INTO result;
 ELSE
  RAISE EXCEPTION 'Invalid action';
 END IF;
 IF result.id IS NULL THEN RAISE EXCEPTION 'Call unavailable'; END IF;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.telfy_transition(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_transition(uuid,uuid,text) TO service_role;