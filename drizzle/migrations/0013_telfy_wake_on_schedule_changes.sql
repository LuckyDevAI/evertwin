ALTER TABLE public.telfy_dispatch_config ADD COLUMN dispatch_url text;
CREATE OR REPLACE FUNCTION public.telfy_wake_dispatch() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE dispatch_token text; endpoint text; BEGIN
 SELECT token::text,dispatch_url INTO dispatch_token,endpoint FROM telfy_dispatch_config WHERE id=1;
 IF dispatch_token IS NOT NULL AND endpoint IS NOT NULL THEN
 PERFORM net.http_post(url:=endpoint,headers:=jsonb_build_object('Content-Type','application/json','x-telfy-secret',dispatch_token),body:='{}'::jsonb);
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
 EXCEPTION WHEN OTHERS THEN IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
 END $$;
CREATE TRIGGER telfy_schedule_wake AFTER INSERT OR UPDATE ON public.telfy_settings FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE TRIGGER telfy_reminder_wake AFTER INSERT OR UPDATE OR DELETE ON public.reminders FOR EACH ROW EXECUTE FUNCTION public.telfy_wake_dispatch();
CREATE TRIGGER telfy_snooze_wake AFTER UPDATE ON public.telfy_calls FOR EACH ROW WHEN (NEW.status='snoozed' AND NEW.attempt<>OLD.attempt) EXECUTE FUNCTION public.telfy_wake_dispatch();