CREATE TABLE public.telfy_settings (
 user_id uuid PRIMARY KEY, enabled boolean NOT NULL DEFAULT false, days integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6,7], hour integer NOT NULL DEFAULT 20 CHECK (hour BETWEEN 0 AND 23), minute integer NOT NULL DEFAULT 0 CHECK (minute IN (0,10,20,30,40,50)), timezone text NOT NULL DEFAULT 'Europe/Rome', reminders_enabled boolean NOT NULL DEFAULT false, sound_enabled boolean NOT NULL DEFAULT true, vibration_enabled boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now(), CHECK (cardinality(days) BETWEEN 1 AND 7 AND days <@ ARRAY[1,2,3,4,5,6,7])
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.telfy_settings TO authenticated;
GRANT ALL ON public.telfy_settings TO service_role;
ALTER TABLE public.telfy_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own Telfy settings" ON public.telfy_settings FOR ALL TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE FUNCTION public.telfy_validate_timezone() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name=NEW.timezone) THEN RAISE EXCEPTION 'Invalid timezone'; END IF; NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER telfy_timezone BEFORE INSERT OR UPDATE ON public.telfy_settings FOR EACH ROW EXECUTE FUNCTION public.telfy_validate_timezone();
CREATE TABLE public.telfy_jokes (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, text text NOT NULL CHECK (length(text) BETWEEN 3 AND 900), kind text NOT NULL DEFAULT 'battuta' CHECK(kind IN ('barzelletta','battuta','freddura')), language text NOT NULL DEFAULT 'it', source text NOT NULL DEFAULT 'Contenuto originale Telfy', source_hash text NOT NULL UNIQUE, active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.telfy_jokes TO authenticated;
GRANT ALL ON public.telfy_jokes TO service_role;
GRANT USAGE,SELECT ON SEQUENCE public.telfy_jokes_id_seq TO service_role;
ALTER TABLE public.telfy_jokes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read active jokes" ON public.telfy_jokes FOR SELECT TO authenticated USING(active);
CREATE TABLE public.telfy_usage (
 user_id uuid NOT NULL, used_date date NOT NULL, joke_id bigint NOT NULL REFERENCES public.telfy_jokes(id), used_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,used_date)
);
GRANT SELECT ON public.telfy_usage TO authenticated;
GRANT ALL ON public.telfy_usage TO service_role;
ALTER TABLE public.telfy_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own joke history" ON public.telfy_usage FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.telfy_calls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, occurrence_key text NOT NULL, kind text NOT NULL CHECK(kind IN ('joke','reminder','test')), message text, joke_id bigint REFERENCES public.telfy_jokes(id), due_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','ringing','answered','completed','snoozed','missed','cancelled')), answered_at timestamptz, completed_at timestamptz, attempt integer NOT NULL DEFAULT 0, push_id uuid, push_sent_at timestamptz, push_attempts integer NOT NULL DEFAULT 0, push_error text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,occurrence_key)
);
GRANT SELECT ON public.telfy_calls TO authenticated;
GRANT ALL ON public.telfy_calls TO service_role;
ALTER TABLE public.telfy_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own Telfy calls" ON public.telfy_calls FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE INDEX telfy_due_idx ON public.telfy_calls(due_at) WHERE status IN ('pending','snoozed','ringing');
CREATE FUNCTION public.telfy_daily_joke(_user_id uuid,_date date,_language text DEFAULT 'it') RETURNS public.telfy_jokes LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE chosen public.telfy_jokes; BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text||_date::text,0));
 SELECT j.* INTO chosen FROM telfy_usage u JOIN telfy_jokes j ON j.id=u.joke_id WHERE u.user_id=_user_id AND u.used_date=_date;
 IF chosen.id IS NOT NULL THEN RETURN chosen; END IF;
 SELECT j.* INTO chosen FROM telfy_jokes j WHERE j.active AND j.language=_language AND NOT EXISTS (SELECT 1 FROM telfy_usage u WHERE u.user_id=_user_id AND u.joke_id=j.id) ORDER BY j.id LIMIT 1;
 IF chosen.id IS NULL THEN SELECT j.* INTO chosen FROM telfy_jokes j LEFT JOIN (SELECT joke_id,max(used_at) last_used FROM telfy_usage WHERE user_id=_user_id GROUP BY joke_id) u ON u.joke_id=j.id WHERE j.active AND j.language=_language ORDER BY u.last_used ASC NULLS FIRST,j.id LIMIT 1; END IF;
 IF chosen.id IS NULL THEN SELECT j.* INTO chosen FROM telfy_jokes j WHERE j.active AND j.language='it' ORDER BY j.id LIMIT 1; END IF;
 IF chosen.id IS NOT NULL THEN INSERT INTO telfy_usage(user_id,used_date,joke_id) VALUES(_user_id,_date,chosen.id); END IF; RETURN chosen; END $$;
REVOKE ALL ON FUNCTION public.telfy_daily_joke(uuid,date,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_daily_joke(uuid,date,text) TO service_role;
CREATE FUNCTION public.telfy_transition(_user_id uuid,_id uuid,_action text) RETURNS public.telfy_calls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE result public.telfy_calls; BEGIN
 IF _action='answer' THEN UPDATE telfy_calls SET status='answered',answered_at=now() WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','snoozed','missed') AND due_at<=now() RETURNING * INTO result;
 ELSIF _action='snooze' THEN UPDATE telfy_calls SET status='snoozed',due_at=now()+interval '20 minutes',attempt=attempt+1,push_id=NULL,push_sent_at=NULL,push_attempts=0,push_error=NULL WHERE id=_id AND user_id=_user_id AND status IN ('pending','ringing','missed') AND due_at<=now() RETURNING * INTO result;
 ELSIF _action='complete' THEN UPDATE telfy_calls SET status='completed',completed_at=now() WHERE id=_id AND user_id=_user_id AND status='answered' RETURNING * INTO result;
 ELSIF _action='miss' THEN UPDATE telfy_calls SET status='missed' WHERE id=_id AND user_id=_user_id AND status='ringing' RETURNING * INTO result;
 ELSE RAISE EXCEPTION 'Invalid action'; END IF;
 IF result.id IS NULL THEN RAISE EXCEPTION 'Call unavailable'; END IF; RETURN result; END $$;
REVOKE ALL ON FUNCTION public.telfy_transition(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_transition(uuid,uuid,text) TO service_role;