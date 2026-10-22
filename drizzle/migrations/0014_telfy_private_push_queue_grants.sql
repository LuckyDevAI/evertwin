REVOKE ALL ON public.telfy_push_queue FROM anon,authenticated;
GRANT ALL ON public.telfy_push_queue TO service_role;