
-- Table to store WebAuthn credentials for biometric login
CREATE TABLE public.webauthn_credentials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  device_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.webauthn_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own credentials"
ON public.webauthn_credentials FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own credentials"
ON public.webauthn_credentials FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own credentials"
ON public.webauthn_credentials FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own credentials"
ON public.webauthn_credentials FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Table to store WebAuthn challenges temporarily
CREATE TABLE public.webauthn_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  email TEXT,
  challenge TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('registration', 'authentication')),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.webauthn_challenges ENABLE ROW LEVEL SECURITY;

-- Challenges need to be readable by the edge function (service role), 
-- but also by authenticated users for registration
CREATE POLICY "Users can view their own challenges"
ON public.webauthn_challenges FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own challenges"
ON public.webauthn_challenges FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow anon to read challenges for authentication (login flow)
CREATE POLICY "Anyone can read challenges by email"
ON public.webauthn_challenges FOR SELECT
TO anon
USING (true);

CREATE POLICY "Anyone can insert challenges for auth"
ON public.webauthn_challenges FOR INSERT
TO anon
WITH CHECK (type = 'authentication');

-- Trigger for updated_at
CREATE TRIGGER update_webauthn_credentials_updated_at
BEFORE UPDATE ON public.webauthn_credentials
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
