
-- Fix qwen3_models: restrict to authenticated users only
DROP POLICY IF EXISTS "models_public_read" ON public.qwen3_models;
CREATE POLICY "Authenticated users can read models"
ON public.qwen3_models
FOR SELECT
TO authenticated
USING (true);
