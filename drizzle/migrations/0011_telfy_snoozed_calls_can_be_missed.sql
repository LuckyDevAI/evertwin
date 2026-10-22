CREATE OR REPLACE FUNCTION public.telfy_enqueue_due() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM public.telfy_enqueue_at(now());
 UPDATE public.telfy_calls SET status='missed' WHERE status='snoozed' AND due_at<now()-interval '10 minutes';
END $$;