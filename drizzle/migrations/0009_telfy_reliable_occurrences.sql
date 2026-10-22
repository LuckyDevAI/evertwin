CREATE OR REPLACE FUNCTION public.telfy_enqueue_due() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE s public.telfy_settings; clock timestamp; day_key date; BEGIN
 FOR s IN SELECT * FROM telfy_settings WHERE enabled OR reminders_enabled LOOP
 clock:=now() AT TIME ZONE s.timezone; day_key:=clock::date;
 IF s.enabled AND extract(isodow FROM clock)::integer=ANY(s.days) AND clock>=day_key+s.hour*interval '1 hour'+s.minute*interval '1 minute' AND clock<day_key+s.hour*interval '1 hour'+s.minute*interval '1 minute'+interval '2 minutes' THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,due_at) VALUES(s.user_id,'joke:'||day_key,'joke',now()) ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF;
 IF s.reminders_enabled THEN
 INSERT INTO telfy_calls(user_id,occurrence_key,kind,message,due_at)
 SELECT s.user_id,'reminder:'||r.id||':'||local_due::date,'reminder',left('Promemoria: '||r.title||coalesce('. '||r.description,''),1000),instant
 FROM reminders r CROSS JOIN LATERAL (
 SELECT CASE WHEN r.recurrence_type='once' THEN r.remind_at AT TIME ZONE s.timezone ELSE day_key+(r.remind_at AT TIME ZONE s.timezone)::time END AS local_due
 ) l CROSS JOIN LATERAL (SELECT local_due AT TIME ZONE s.timezone AS instant) d
 WHERE r.user_id=s.user_id AND r.is_active AND NOT coalesce(r.is_deleted,false) AND r.remind_at<=now() AND instant<=now() AND instant>now()-interval '2 minutes'
 AND (r.recurrence_type='once' OR r.recurrence_type='daily' OR
 (r.recurrence_type='weekly' AND extract(dow FROM local_due)::integer=ANY(coalesce(r.recurrence_days,ARRAY[extract(dow FROM r.remind_at AT TIME ZONE s.timezone)::integer]))) OR
 (r.recurrence_type='monthly' AND extract(day FROM local_due)=extract(day FROM r.remind_at AT TIME ZONE s.timezone)) OR
 (r.recurrence_type='yearly' AND to_char(local_due,'MM-DD')=to_char(r.remind_at AT TIME ZONE s.timezone,'MM-DD')))
 ON CONFLICT(user_id,occurrence_key) DO NOTHING;
 END IF;
 END LOOP;
 UPDATE telfy_calls SET status='missed' WHERE status IN ('ringing','pending') AND due_at<now()-interval '5 minutes';
 END $$;
CREATE OR REPLACE FUNCTION public.telfy_daily_joke(_user_id uuid,_date date,_language text DEFAULT 'it') RETURNS public.telfy_jokes LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE chosen public.telfy_jokes; selected_language text; BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT j.* INTO chosen FROM telfy_usage u JOIN telfy_jokes j ON j.id=u.joke_id WHERE u.user_id=_user_id AND u.used_date=_date;
 IF chosen.id IS NOT NULL THEN RETURN chosen; END IF;
 selected_language:=split_part(_language,'-',1);
 IF NOT EXISTS(SELECT 1 FROM telfy_jokes WHERE active AND language=selected_language) THEN selected_language:='it'; END IF;
 SELECT j.* INTO chosen FROM telfy_jokes j WHERE j.active AND j.language=selected_language AND NOT EXISTS (SELECT 1 FROM telfy_usage u WHERE u.user_id=_user_id AND u.joke_id=j.id) ORDER BY j.id LIMIT 1;
 IF chosen.id IS NULL THEN SELECT j.* INTO chosen FROM telfy_jokes j LEFT JOIN (SELECT joke_id,max(used_at) last_used FROM telfy_usage WHERE user_id=_user_id GROUP BY joke_id) u ON u.joke_id=j.id WHERE j.active AND j.language=selected_language ORDER BY u.last_used ASC NULLS FIRST,j.id LIMIT 1; END IF;
 IF chosen.id IS NOT NULL THEN INSERT INTO telfy_usage(user_id,used_date,joke_id) VALUES(_user_id,_date,chosen.id); END IF; RETURN chosen; END $$;