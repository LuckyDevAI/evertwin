CREATE OR REPLACE FUNCTION public.telfy_expire_calls(_clock timestamptz,_user uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 UPDATE public.telfy_calls SET status='snoozed',attempt=1,due_at=due_at+interval '10 minutes 30 seconds',push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL WHERE (_user IS NULL OR user_id=_user) AND status IN ('pending','ringing','snoozed') AND attempt=0 AND due_at<=_clock-interval '30 seconds';
 WITH finished AS (
 UPDATE public.telfy_calls SET status='missed',attempt=attempt+1 WHERE (_user IS NULL OR user_id=_user) AND status IN ('pending','ringing','snoozed') AND attempt>=1 AND due_at<=_clock-interval '30 seconds' RETURNING id,user_id,attempt
 ) INSERT INTO public.telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for) SELECT id,user_id,attempt,'call',_clock FROM finished ON CONFLICT(call_id,attempt,phase) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.telfy_expire_calls(timestamptz,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_expire_calls(timestamptz,uuid) TO service_role;