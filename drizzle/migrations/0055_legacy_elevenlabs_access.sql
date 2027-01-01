CREATE TABLE public.elevenlabs_access (user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.elevenlabs_access TO authenticated;
GRANT ALL ON public.elevenlabs_access TO service_role;
ALTER TABLE public.elevenlabs_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own voice entitlement" ON public.elevenlabs_access FOR SELECT TO authenticated USING (auth.uid() = user_id);
INSERT INTO public.elevenlabs_access(user_id) VALUES ('ae30a009-1b8a-4542-82a8-c2d6468c0e72'),('16f83b7a-5aff-4e24-8af8-394c0d9fca24'),('a88f7b9e-3c17-48b1-99fc-9ec73d5b501c'),('381f2b72-c4f5-4357-9002-1fa120f0f901'),('bee01a6a-67c2-42eb-856f-4670eef45f43'),('c7ecc777-d27f-4a1e-953b-1943a43825d6'),('b67a76aa-e3fc-4f8d-b116-b83a407f6d94'),('0d0d95b8-16c3-4311-8bb7-e4c0dddabc67'),('7df40238-0c74-44d6-a142-f9837a662669'),('0672e7d3-b1ef-4731-ba0a-00a4d6819aee');