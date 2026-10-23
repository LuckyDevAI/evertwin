CREATE OR REPLACE FUNCTION public.telfy_catalog_finish(_period text,_lease uuid,_items jsonb,_rejected integer DEFAULT 0) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
 IF added_count=0 THEN
  UPDATE public.telfy_catalog_runs SET status='paused',added=0,rejected=_rejected,error='Nessuna nuova battuta: contenuti già presenti',completed_at=NULL WHERE period=_period;
  UPDATE public.telfy_catalog_config SET paused=true,pause_reason='Nessuna nuova battuta: contenuti già presenti',lease_id=NULL,lease_until=NULL,updated_at=now() WHERE id=1 AND lease_id=_lease;
 ELSE
  UPDATE public.telfy_catalog_runs SET status='completed',added=added_count,rejected=_rejected,completed_at=now(),error=NULL WHERE period=_period;
  UPDATE public.telfy_catalog_config SET lease_id=NULL,lease_until=NULL,updated_at=now() WHERE id=1 AND lease_id=_lease;
 END IF;
 RETURN added_count;
END; $$;
REVOKE ALL ON FUNCTION public.telfy_catalog_finish(text,uuid,jsonb,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.telfy_catalog_finish(text,uuid,jsonb,integer) TO service_role;