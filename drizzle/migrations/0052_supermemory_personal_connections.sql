ALTER TABLE public.external_memories ADD COLUMN api_key_id uuid REFERENCES public.user_api_keys(id) ON DELETE SET NULL, ADD COLUMN source_note_id uuid, ADD COLUMN content_hash text;
CREATE INDEX external_memories_key_idx ON public.external_memories(user_id, api_key_id, id);
CREATE UNIQUE INDEX external_memories_note_copy_idx ON public.external_memories(user_id, api_key_id, source_note_id);
REVOKE INSERT ON public.external_memories FROM anon, authenticated;
CREATE OR REPLACE FUNCTION public.protect_supermemory_id() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF coalesce(auth.role(), '') IN ('authenticated','anon') AND (NEW.supermemory_id IS DISTINCT FROM OLD.supermemory_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.api_key_id IS DISTINCT FROM OLD.api_key_id OR NEW.source_note_id IS DISTINCT FROM OLD.source_note_id OR NEW.content_hash IS DISTINCT FROM OLD.content_hash) THEN RAISE EXCEPTION 'Supermemory linkage is server-managed'; END IF;
RETURN NEW; END; $$;
COMMENT ON COLUMN public.external_memories.api_key_id IS 'Personal Supermemory connection: null marks legacy/disconnected entries, which must never be accessed through another key.';
CREATE OR REPLACE FUNCTION public.cleanup_supermemory_connection() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN DELETE FROM public.user_api_keys WHERE user_id=OLD.id AND provider='supermemory'; RETURN OLD; END; $$;
CREATE TRIGGER cleanup_supermemory_connection BEFORE DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.cleanup_supermemory_connection();