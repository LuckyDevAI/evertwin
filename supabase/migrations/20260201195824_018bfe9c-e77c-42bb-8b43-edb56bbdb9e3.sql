-- Create profiles table for digital twin owners
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create heirs table (authorized recipients)
CREATE TABLE public.heirs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  heir_email TEXT NOT NULL,
  heir_name TEXT,
  relationship TEXT, -- 'erede', 'amico', 'famiglia', 'società', 'club', 'altro'
  notes TEXT,
  access_granted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(owner_id, heir_email)
);

-- Enable RLS on heirs
ALTER TABLE public.heirs ENABLE ROW LEVEL SECURITY;

-- Heirs policies - owner can manage their heirs
CREATE POLICY "Owners can view their heirs"
ON public.heirs FOR SELECT
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can add heirs"
ON public.heirs FOR INSERT
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their heirs"
ON public.heirs FOR UPDATE
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their heirs"
ON public.heirs FOR DELETE
USING (auth.uid() = owner_id);

-- Create encrypted exports log table
CREATE TABLE public.encrypted_exports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  export_key_hash TEXT NOT NULL, -- hash of encryption key (not the key itself!)
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  download_count INTEGER DEFAULT 0
);

-- Enable RLS on encrypted_exports
ALTER TABLE public.encrypted_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their exports"
ON public.encrypted_exports FOR SELECT
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can create exports"
ON public.encrypted_exports FOR INSERT
WITH CHECK (auth.uid() = owner_id);

-- Update memories table to link to user
ALTER TABLE public.memories 
ADD CONSTRAINT memories_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update memories policies for authenticated users
DROP POLICY IF EXISTS "Anyone can create memories" ON public.memories;

CREATE POLICY "Authenticated users can create their own memories"
ON public.memories FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own memories"
ON public.memories FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own memories"
ON public.memories FOR DELETE
USING (auth.uid() = user_id);

-- Heirs can view memories they're authorized for
CREATE POLICY "Heirs can view authorized memories"
ON public.memories FOR SELECT
USING (
  user_id IS NULL -- public memories
  OR auth.uid() = user_id -- owner's own memories
  OR EXISTS (
    SELECT 1 FROM public.heirs 
    WHERE heirs.owner_id = memories.user_id 
    AND heirs.heir_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  )
);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for auto-creating profile
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Trigger for updating timestamps
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_heirs_updated_at
BEFORE UPDATE ON public.heirs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();