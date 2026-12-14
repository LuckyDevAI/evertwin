CREATE TABLE public.globe_alert_settings (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90), longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
 radius_km integer NOT NULL DEFAULT 50 CHECK(radius_km IN (10,50,300)), location_name text NOT NULL DEFAULT 'Vicino a me' CHECK(length(location_name)<=100),
 language text NOT NULL DEFAULT 'it' CHECK(language IN ('it','en')), next_check_at timestamptz NOT NULL DEFAULT now(), last_check_at timestamptz, level text NOT NULL DEFAULT 'unknown' CHECK(level IN ('unknown','green','yellow','red')), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.globe_alert_settings TO authenticated;
GRANT ALL ON public.globe_alert_settings TO service_role;
ALTER TABLE public.globe_alert_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own Globe settings read" ON public.globe_alert_settings FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY "Own Globe settings insert" ON public.globe_alert_settings FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Own Globe settings update" ON public.globe_alert_settings FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Own Globe settings delete" ON public.globe_alert_settings FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX globe_alert_next_check_idx ON public.globe_alert_settings(next_check_at);
CREATE TABLE public.globe_alert_feed (
 id integer PRIMARY KEY CHECK(id=1), events jsonb NOT NULL DEFAULT '[]', coverage jsonb NOT NULL DEFAULT '{}', fetched_at timestamptz, lease_until timestamptz
);
GRANT SELECT ON public.globe_alert_feed TO authenticated;
GRANT ALL ON public.globe_alert_feed TO service_role;
ALTER TABLE public.globe_alert_feed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read public Globe feed" ON public.globe_alert_feed FOR SELECT TO authenticated USING(true);
INSERT INTO public.globe_alert_feed(id) VALUES(1);
CREATE FUNCTION public.globe_claim_feed() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE globe_alert_feed SET lease_until=now()+interval '2 minutes' WHERE id=1 AND (fetched_at IS NULL OR fetched_at<now()-interval '6 minutes') AND (lease_until IS NULL OR lease_until<now());
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.globe_claim_feed() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.globe_claim_feed() TO service_role;
CREATE FUNCTION public.globe_enqueue_call(_user uuid,_event_key text,_level text,_message text) RETURNS SETOF public.telfy_calls LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF _level NOT IN ('yellow','red') OR length(_event_key)>180 OR length(_message)>3000 THEN RAISE EXCEPTION 'Invalid alert'; END IF;
 IF NOT EXISTS(SELECT 1 FROM globe_alert_settings WHERE user_id=_user) THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('globe:'||_user::text,0));
 IF _level='yellow' AND EXISTS(SELECT 1 FROM telfy_calls WHERE user_id=_user AND occurrence_key='globe:'||_event_key||':red') THEN RETURN; END IF;
 RETURN QUERY INSERT INTO telfy_calls(user_id,occurrence_key,kind,message,due_at,event_due_at,lead_minutes)
 VALUES(_user,'globe:'||_event_key||':'||_level,'reminder',_message,now(),now(),0)
 ON CONFLICT(user_id,occurrence_key) DO NOTHING RETURNING *;
END $$;
REVOKE ALL ON FUNCTION public.globe_enqueue_call(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.globe_enqueue_call(uuid,text,text,text) TO service_role;
CREATE TRIGGER globe_call_wake AFTER INSERT ON public.telfy_calls FOR EACH ROW WHEN(NEW.occurrence_key LIKE 'globe:%') EXECUTE FUNCTION public.telfy_wake_dispatch();