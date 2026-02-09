
-- Global app settings table (key-value store for admin config)
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can read/write settings
CREATE POLICY "Admins can read settings"
  ON public.app_settings FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert settings"
  ON public.app_settings FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update settings"
  ON public.app_settings FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete settings"
  ON public.app_settings FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Seed default settings
INSERT INTO public.app_settings (key, value, description) VALUES
  ('registration_enabled', 'true'::jsonb, 'Abilita/disabilita nuove registrazioni'),
  ('maintenance_mode', 'false'::jsonb, 'Modalità manutenzione attiva'),
  ('maintenance_message', '"Il sistema è in manutenzione. Torneremo presto!"'::jsonb, 'Messaggio manutenzione'),
  ('features_config', '{"chat":true,"sport":true,"music":true,"health":true,"stories":true,"memories":true,"videos":true,"voice":true,"work":true,"routines":true,"grocery":true,"social":true,"reminders":true,"alarms":true}'::jsonb, 'Funzionalità abilitate'),
  ('default_storage_limits', '{"free":1,"argento":5,"oro":15,"platino":30,"palladio":70,"plutonio":120,"uranio":200}'::jsonb, 'Limiti storage di default per piano (GB)');

-- RPC to get all settings (admin only)
CREATE OR REPLACE FUNCTION public.admin_get_settings()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  SELECT jsonb_object_agg(key, value) INTO result FROM app_settings;
  RETURN COALESCE(result, '{}'::jsonb);
END;
$$;

-- RPC to update a setting (admin only)
CREATE OR REPLACE FUNCTION public.admin_update_setting(_key text, _value jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  UPDATE app_settings SET value = _value, updated_at = now(), updated_by = auth.uid()
  WHERE key = _key;

  IF NOT FOUND THEN
    INSERT INTO app_settings (key, value, updated_by) VALUES (_key, _value, auth.uid());
  END IF;
END;
$$;
