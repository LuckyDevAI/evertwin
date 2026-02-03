-- Create health_prescriptions table for medical prescriptions (ricette)
CREATE TABLE public.health_prescriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_data TEXT NOT NULL,
  prescription_type TEXT NOT NULL DEFAULT 'medication',
  prescription_date DATE,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create health_reminders table for medication/prescription reminders
CREATE TABLE public.health_reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  encrypted_data TEXT NOT NULL,
  reminder_type TEXT NOT NULL DEFAULT 'medication',
  remind_time TIME NOT NULL,
  days_of_week INTEGER[] DEFAULT '{0,1,2,3,4,5,6}'::integer[],
  is_active BOOLEAN DEFAULT true,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on health_prescriptions
ALTER TABLE public.health_prescriptions ENABLE ROW LEVEL SECURITY;

-- RLS policies for health_prescriptions
CREATE POLICY "Users can view their prescriptions"
  ON public.health_prescriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their prescriptions"
  ON public.health_prescriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their prescriptions"
  ON public.health_prescriptions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their prescriptions"
  ON public.health_prescriptions FOR DELETE
  USING (auth.uid() = user_id);

-- Enable RLS on health_reminders
ALTER TABLE public.health_reminders ENABLE ROW LEVEL SECURITY;

-- RLS policies for health_reminders
CREATE POLICY "Users can view their health reminders"
  ON public.health_reminders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their health reminders"
  ON public.health_reminders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their health reminders"
  ON public.health_reminders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their health reminders"
  ON public.health_reminders FOR DELETE
  USING (auth.uid() = user_id);

-- Create triggers for updated_at
CREATE TRIGGER update_health_prescriptions_updated_at
  BEFORE UPDATE ON public.health_prescriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_health_reminders_updated_at
  BEFORE UPDATE ON public.health_reminders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();