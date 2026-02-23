
DROP TRIGGER IF EXISTS trg_gemma3_sessions_upd ON public.gemma3_sessions;
DROP FUNCTION IF EXISTS public.gemma3_set_updated_at();
DROP TABLE IF EXISTS public.gemma3_messages;
DROP TABLE IF EXISTS public.gemma3_sessions;
DROP TABLE IF EXISTS public.gemma3_models;
