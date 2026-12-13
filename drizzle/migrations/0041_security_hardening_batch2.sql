DROP POLICY IF EXISTS "Heirs can view their used token history" ON public.heir_access_tokens;
CREATE POLICY "Heirs can view their used token history" ON public.heir_access_tokens FOR SELECT TO authenticated
USING (used_at IS NOT NULL AND EXISTS (SELECT 1 FROM public.heirs h WHERE h.id = heir_access_tokens.heir_id AND h.is_deleted = false AND h.access_granted_at IS NOT NULL AND h.heir_user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.protect_voice_sample_server_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.elevenlabs_voice_id := NULL; NEW.fish_voice_id := NULL; NEW.status := 'pending';
    ELSE
      NEW.elevenlabs_voice_id := OLD.elevenlabs_voice_id; NEW.fish_voice_id := OLD.fish_voice_id; NEW.status := OLD.status;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_voice_sample_server_fields ON public.voice_samples;
CREATE TRIGGER protect_voice_sample_server_fields BEFORE INSERT OR UPDATE ON public.voice_samples FOR EACH ROW EXECUTE FUNCTION public.protect_voice_sample_server_fields();

CREATE OR REPLACE FUNCTION public.cassaforte_enforce_quota()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE obj_size bigint := 0;
BEGIN
  IF NEW.storage_path IS NOT NULL THEN
    IF NEW.storage_path NOT LIKE NEW.user_id::text || '/%' OR NEW.storage_path LIKE '%..%' THEN
      RAISE EXCEPTION 'Percorso cassaforte non valido';
    END IF;
    SELECT coalesce((o.metadata->>'size')::bigint, 0) INTO obj_size FROM storage.objects o
      WHERE o.bucket_id = 'cassaforte' AND o.name = NEW.storage_path;
    obj_size := coalesce(obj_size, 0);
  END IF;
  NEW.size_bytes := obj_size + coalesce(length(NEW.payload::text), 0);
  IF (SELECT COALESCE(SUM(size_bytes),0) FROM public.cassaforte_items WHERE user_id = NEW.user_id AND id <> NEW.id) + NEW.size_bytes > 1073741824 THEN
    RAISE EXCEPTION 'Cassaforte piena: limite 1 GB';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.protect_blog_post_counters()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.likes_count := 0; NEW.comments_count := 0;
    ELSE
      NEW.likes_count := OLD.likes_count; NEW.comments_count := OLD.comments_count;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_blog_post_counters ON public.blog_posts;
CREATE TRIGGER protect_blog_post_counters BEFORE INSERT OR UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.protect_blog_post_counters();