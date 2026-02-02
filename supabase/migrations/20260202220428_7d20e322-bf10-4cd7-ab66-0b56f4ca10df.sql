-- Add first_name, last_name, and relationship to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT,
ADD COLUMN IF NOT EXISTS relationship TEXT DEFAULT 'titolare';

-- Add comment for relationship values
COMMENT ON COLUMN public.profiles.relationship IS 'Relationship type: titolare, papà, mamma, nonno, nonna, zio, zia, fratello, sorella, figlio, figlia, cugino, cugina, amico, amica, altro';