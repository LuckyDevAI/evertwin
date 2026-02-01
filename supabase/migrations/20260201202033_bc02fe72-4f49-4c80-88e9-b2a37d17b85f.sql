-- Add birth_date and release settings to profiles
ALTER TABLE public.profiles 
ADD COLUMN birth_date date,
ADD COLUMN death_date date,
ADD COLUMN release_mode text DEFAULT 'death' CHECK (release_mode IN ('death', 'next_birthday')),
ADD COLUMN release_active boolean DEFAULT false;

-- Create OTP table for heirs access
CREATE TABLE public.heir_access_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  heir_id uuid NOT NULL REFERENCES public.heirs(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  otp_code text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL,
  used_at timestamp with time zone,
  anniversary_year integer NOT NULL
);

-- Enable RLS
ALTER TABLE public.heir_access_tokens ENABLE ROW LEVEL SECURITY;

-- Owners can view tokens they created
CREATE POLICY "Owners can view their tokens"
ON public.heir_access_tokens
FOR SELECT
USING (auth.uid() = owner_id);

-- Heirs can view their own tokens (via email match)
CREATE POLICY "Heirs can view their tokens"
ON public.heir_access_tokens
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM heirs h
    WHERE h.id = heir_access_tokens.heir_id
    AND h.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  )
);

-- System can insert tokens (for edge function)
CREATE POLICY "System can insert tokens"
ON public.heir_access_tokens
FOR INSERT
WITH CHECK (true);

-- Index for OTP lookup
CREATE INDEX idx_heir_tokens_otp ON public.heir_access_tokens(otp_code) WHERE used_at IS NULL;