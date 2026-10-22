CREATE OR REPLACE FUNCTION public.telfy_invalidate_schedule() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF TG_TABLE_NAME='telfy_settings' THEN
 IF (NEW.enabled,NEW.days,NEW.hour,NEW.minute,NEW.timezone,NEW.reminders_enabled) IS DISTINCT FROM (OLD.enabled,OLD.days,OLD.hour,OLD.minute,OLD.timezone,OLD.reminders_enabled) THEN
 UPDATE telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id WHERE user_id=NEW.user_id AND due_at>now() AND status IN ('pending','snoozed','ringing') AND kind IN ('joke','reminder');
 END IF;
 ELSE
 UPDATE telfy_calls SET status='cancelled',occurrence_key=occurrence_key||':cancelled:'||id WHERE user_id=OLD.user_id AND occurrence_key LIKE 'reminder:'||OLD.id||':%' AND due_at>now() AND status IN ('pending','snoozed','ringing');
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
CREATE FUNCTION public.telfy_wake_dispatch() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE dispatch_token text; BEGIN
 IF TG_TABLE_NAME='telfy_calls' AND NEW.status NOT IN ('snoozed','cancelled') THEN RETURN NEW; END IF;
 SELECT token::text INTO dispatch_token FROM telfy_dispatch_config WHERE id=1;
 IF dispatch_token IS NOT NULL THEN
 PERFORM net.http_post(url:=current_setting('app.settings.supabase_url',true)||'/functions/v1/telfy-dispatch',headers:=jsonb_build_object('Content-Type','application/json','x-telfy-secret',dispatch_token),body:='{}'::jsonb);
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;