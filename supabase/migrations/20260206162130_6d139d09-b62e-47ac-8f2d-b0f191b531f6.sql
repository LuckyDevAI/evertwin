
-- Sport activities table
CREATE TABLE public.sport_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  activity_type TEXT NOT NULL,
  title TEXT,
  description TEXT,
  duration_minutes INTEGER,
  distance_km NUMERIC(8,2),
  calories INTEGER,
  notes TEXT,
  activity_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.sport_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their sport activities" ON public.sport_activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their sport activities" ON public.sport_activities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their sport activities" ON public.sport_activities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their sport activities" ON public.sport_activities FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_sport_activities_updated_at BEFORE UPDATE ON public.sport_activities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Work experiences table
CREATE TABLE public.work_experiences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  company TEXT NOT NULL,
  role TEXT,
  sector TEXT,
  description TEXT,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT false,
  skills TEXT[],
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.work_experiences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their work experiences" ON public.work_experiences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their work experiences" ON public.work_experiences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their work experiences" ON public.work_experiences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their work experiences" ON public.work_experiences FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_work_experiences_updated_at BEFORE UPDATE ON public.work_experiences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
