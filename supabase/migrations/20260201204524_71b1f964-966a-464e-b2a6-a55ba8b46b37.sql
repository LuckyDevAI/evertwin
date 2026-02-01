-- Create health data tables with encryption support
-- Health metrics (weight, height, blood pressure, heart rate, etc.)
CREATE TABLE public.health_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_data TEXT NOT NULL, -- AES-256 encrypted JSON
  metric_type TEXT NOT NULL, -- 'weight', 'blood_pressure', 'heart_rate', etc.
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Health activities (steps, calories, workouts, sleep)
CREATE TABLE public.health_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_data TEXT NOT NULL, -- AES-256 encrypted JSON
  activity_type TEXT NOT NULL, -- 'steps', 'calories', 'workout', 'sleep'
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Medical records (conditions, allergies, medications, visits)
CREATE TABLE public.health_medical_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_data TEXT NOT NULL, -- AES-256 encrypted JSON
  record_type TEXT NOT NULL, -- 'condition', 'allergy', 'medication', 'visit'
  record_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Medical documents (PDFs, images of reports)
CREATE TABLE public.health_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_file_path TEXT NOT NULL, -- Path in storage
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  document_type TEXT NOT NULL, -- 'report', 'prescription', 'lab_result', 'imaging'
  document_date DATE,
  notes TEXT, -- Encrypted notes
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Health section access (2FA OTP tokens)
CREATE TABLE public.health_access_tokens (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  otp_code TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE,
  session_token TEXT -- Token for current session after OTP verification
);

-- Health encryption keys (for password-based encryption)
CREATE TABLE public.health_encryption_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  key_salt TEXT NOT NULL, -- Salt for PBKDF2
  key_verification TEXT NOT NULL, -- Hash to verify password
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.health_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_access_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_encryption_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies for health_metrics
CREATE POLICY "Users can view their health metrics"
ON public.health_metrics FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their health metrics"
ON public.health_metrics FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their health metrics"
ON public.health_metrics FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their health metrics"
ON public.health_metrics FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for health_activities
CREATE POLICY "Users can view their health activities"
ON public.health_activities FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their health activities"
ON public.health_activities FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their health activities"
ON public.health_activities FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their health activities"
ON public.health_activities FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for health_medical_records
CREATE POLICY "Users can view their medical records"
ON public.health_medical_records FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their medical records"
ON public.health_medical_records FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their medical records"
ON public.health_medical_records FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their medical records"
ON public.health_medical_records FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for health_documents
CREATE POLICY "Users can view their health documents"
ON public.health_documents FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their health documents"
ON public.health_documents FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their health documents"
ON public.health_documents FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their health documents"
ON public.health_documents FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for health_access_tokens
CREATE POLICY "Users can view their access tokens"
ON public.health_access_tokens FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their access tokens"
ON public.health_access_tokens FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their access tokens"
ON public.health_access_tokens FOR UPDATE
USING (auth.uid() = user_id);

-- RLS Policies for health_encryption_keys
CREATE POLICY "Users can view their encryption keys"
ON public.health_encryption_keys FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their encryption keys"
ON public.health_encryption_keys FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their encryption keys"
ON public.health_encryption_keys FOR UPDATE
USING (auth.uid() = user_id);

-- Create storage bucket for health documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('health-documents', 'health-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for health documents (private bucket)
CREATE POLICY "Users can upload health documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'health-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their health documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'health-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their health documents"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'health-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Triggers for updated_at
CREATE TRIGGER update_health_metrics_updated_at
BEFORE UPDATE ON public.health_metrics
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_health_activities_updated_at
BEFORE UPDATE ON public.health_activities
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_health_medical_records_updated_at
BEFORE UPDATE ON public.health_medical_records
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_health_documents_updated_at
BEFORE UPDATE ON public.health_documents
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_health_encryption_keys_updated_at
BEFORE UPDATE ON public.health_encryption_keys
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();