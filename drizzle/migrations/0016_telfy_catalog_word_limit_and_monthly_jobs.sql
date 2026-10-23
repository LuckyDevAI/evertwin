CREATE OR REPLACE FUNCTION public.telfy_word_count(_text text) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT CASE WHEN btrim(regexp_replace(translate(coalesce(_text,''),chr(160)||chr(8239),'  '),'[[:space:]]+',' ','g'))='' THEN 0 ELSE cardinality(regexp_split_to_array(btrim(regexp_replace(translate(_text,chr(160)||chr(8239),'  '),'[[:space:]]+',' ','g')),' ')) END;
$$;
ALTER TABLE public.telfy_jokes DROP CONSTRAINT telfy_jokes_text_check;
ALTER TABLE public.telfy_jokes ADD CONSTRAINT telfy_jokes_text_check CHECK(length(btrim(text))>=3 AND public.telfy_word_count(text)<=190);
ALTER TABLE public.telfy_jokes ADD COLUMN origin text NOT NULL DEFAULT 'legacy' CHECK(origin IN ('legacy','original','authorized'));
ALTER TABLE public.telfy_jokes ADD COLUMN source_url text;
ALTER TABLE public.telfy_jokes ADD COLUMN permission_note text;
ALTER TABLE public.telfy_jokes ADD COLUMN catalog_period text;

CREATE TABLE public.telfy_catalog_config (
 id integer PRIMARY KEY DEFAULT 1 CHECK(id=1), token uuid NOT NULL DEFAULT gen_random_uuid(), enabled boolean NOT NULL DEFAULT true,
 paused boolean NOT NULL DEFAULT false, pause_reason text, lease_id uuid, lease_until timestamptz, updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.telfy_catalog_config TO service_role;
ALTER TABLE public.telfy_catalog_config ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.telfy_catalog_runs (
 period text PRIMARY KEY CHECK(period ~ '^\d{4}-\d{2}$'), status text NOT NULL CHECK(status IN ('processing','completed','failed','paused')),
 added integer NOT NULL DEFAULT 0, rejected integer NOT NULL DEFAULT 0, error text, started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);
GRANT SELECT ON public.telfy_catalog_runs TO authenticated;
GRANT ALL ON public.telfy_catalog_runs TO service_role;
ALTER TABLE public.telfy_catalog_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read catalog runs" ON public.telfy_catalog_runs FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));

CREATE TABLE public.telfy_catalog_sources (
 id text PRIMARY KEY, name text NOT NULL, url text, status text NOT NULL DEFAULT 'awaiting_permission' CHECK(status IN ('awaiting_permission','authorized','disabled')),
 permission_note text, approved_at timestamptz, approved_by uuid,
 CHECK(status<>'authorized' OR (url IS NOT NULL AND permission_note IS NOT NULL AND length(btrim(permission_note))>=10 AND approved_at IS NOT NULL AND approved_by IS NOT NULL))
);
GRANT SELECT ON public.telfy_catalog_sources TO authenticated;
GRANT ALL ON public.telfy_catalog_sources TO service_role;
ALTER TABLE public.telfy_catalog_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read catalog sources" ON public.telfy_catalog_sources FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));

CREATE FUNCTION public.telfy_catalog_claim(_period text,_resume boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lease uuid:=gen_random_uuid();
BEGIN
 IF _period !~ '^\d{4}-\d{2}$' THEN RAISE EXCEPTION 'Invalid period'; END IF;
 UPDATE public.telfy_catalog_config SET lease_id=lease,lease_until=now()+interval '20 minutes',paused=false,pause_reason=NULL,updated_at=now()
 WHERE id=1 AND enabled AND (NOT paused OR _resume) AND (lease_until IS NULL OR lease_until<=now());
 IF NOT FOUND THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.telfy_catalog_runs WHERE period=_period AND status='completed') THEN
  UPDATE public.telfy_catalog_config SET lease_id=NULL,lease_until=NULL WHERE id=1 AND lease_id=lease; RETURN NULL;
 END IF;
 INSERT INTO public.telfy_catalog_runs(period,status) VALUES(_period,'processing') ON CONFLICT(period) DO UPDATE SET status='processing',error=NULL,started_at=now();
 RETURN lease;
END; $$;
REVOKE ALL ON FUNCTION public.telfy_catalog_claim(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_catalog_claim(text,boolean) TO service_role;

CREATE FUNCTION public.telfy_catalog_finish(_period text,_lease uuid,_items jsonb,_rejected integer DEFAULT 0) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE added_count integer;
BEGIN
 PERFORM 1 FROM public.telfy_catalog_config WHERE id=1 AND lease_id=_lease AND lease_until>now() AND NOT paused FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Catalog lease unavailable'; END IF;
 IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items)>30 THEN RAISE EXCEPTION 'Invalid batch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.telfy_catalog_runs WHERE period=_period AND status='processing') THEN RAISE EXCEPTION 'Run unavailable'; END IF;
 INSERT INTO public.telfy_jokes(text,kind,language,source,source_hash,origin,catalog_period)
 SELECT item->>'text',item->>'kind','it','Originale Telfy · Lovable AI',item->>'source_hash','original',_period FROM jsonb_array_elements(_items) item
 ON CONFLICT(source_hash) DO NOTHING;
 GET DIAGNOSTICS added_count=ROW_COUNT;
 UPDATE public.telfy_catalog_runs SET status='completed',added=added_count,rejected=_rejected,completed_at=now(),error=NULL WHERE period=_period;
 UPDATE public.telfy_catalog_config SET lease_id=NULL,lease_until=NULL,updated_at=now() WHERE id=1 AND lease_id=_lease;
 RETURN added_count;
END; $$;
REVOKE ALL ON FUNCTION public.telfy_catalog_finish(text,uuid,jsonb,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_catalog_finish(text,uuid,jsonb,integer) TO service_role;

CREATE FUNCTION public.telfy_catalog_fail(_period text,_lease uuid,_reason text,_pause boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.telfy_catalog_config WHERE id=1 AND lease_id=_lease FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 UPDATE public.telfy_catalog_runs SET status=CASE WHEN _pause THEN 'paused' ELSE 'failed' END,error=left(_reason,500) WHERE period=_period;
 UPDATE public.telfy_catalog_config SET paused=_pause,pause_reason=CASE WHEN _pause THEN left(_reason,500) ELSE NULL END,lease_id=NULL,lease_until=NULL,updated_at=now() WHERE id=1 AND lease_id=_lease;
END; $$;
REVOKE ALL ON FUNCTION public.telfy_catalog_fail(text,uuid,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_catalog_fail(text,uuid,text,boolean) TO service_role;