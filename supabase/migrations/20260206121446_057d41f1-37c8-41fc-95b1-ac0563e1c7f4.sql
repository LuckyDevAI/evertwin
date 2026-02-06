-- Fix all RLS policies to target 'authenticated' role only
-- This prevents anonymous users from matching any policy

-- ALARMS
DROP POLICY IF EXISTS "Users can create their alarms" ON public.alarms;
DROP POLICY IF EXISTS "Users can delete their alarms" ON public.alarms;
DROP POLICY IF EXISTS "Users can update their alarms" ON public.alarms;
DROP POLICY IF EXISTS "Users can view their alarms" ON public.alarms;

CREATE POLICY "Users can create their alarms" ON public.alarms FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their alarms" ON public.alarms FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their alarms" ON public.alarms FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their alarms" ON public.alarms FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ENCRYPTED_EXPORTS
DROP POLICY IF EXISTS "Owners can create exports" ON public.encrypted_exports;
DROP POLICY IF EXISTS "Owners can view their exports" ON public.encrypted_exports;

CREATE POLICY "Owners can create exports" ON public.encrypted_exports FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can view their exports" ON public.encrypted_exports FOR SELECT TO authenticated USING (auth.uid() = owner_id);

-- HEALTH_ACCESS_TOKENS
DROP POLICY IF EXISTS "Users can insert their access tokens" ON public.health_access_tokens;
DROP POLICY IF EXISTS "Users can update their access tokens" ON public.health_access_tokens;
DROP POLICY IF EXISTS "Users can view their access tokens" ON public.health_access_tokens;
DROP POLICY IF EXISTS "Users can delete their access tokens" ON public.health_access_tokens;

CREATE POLICY "Users can insert their access tokens" ON public.health_access_tokens FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their access tokens" ON public.health_access_tokens FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their access tokens" ON public.health_access_tokens FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their access tokens" ON public.health_access_tokens FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- HEALTH_ACTIVITIES
DROP POLICY IF EXISTS "Users can delete their health activities" ON public.health_activities;
DROP POLICY IF EXISTS "Users can insert their health activities" ON public.health_activities;
DROP POLICY IF EXISTS "Users can update their health activities" ON public.health_activities;
DROP POLICY IF EXISTS "Users can view their health activities" ON public.health_activities;

CREATE POLICY "Users can delete their health activities" ON public.health_activities FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their health activities" ON public.health_activities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their health activities" ON public.health_activities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their health activities" ON public.health_activities FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_DOCUMENTS
DROP POLICY IF EXISTS "Users can delete their health documents" ON public.health_documents;
DROP POLICY IF EXISTS "Users can insert their health documents" ON public.health_documents;
DROP POLICY IF EXISTS "Users can update their health documents" ON public.health_documents;
DROP POLICY IF EXISTS "Users can view their health documents" ON public.health_documents;

CREATE POLICY "Users can delete their health documents" ON public.health_documents FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their health documents" ON public.health_documents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their health documents" ON public.health_documents FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their health documents" ON public.health_documents FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_ENCRYPTION_KEYS
DROP POLICY IF EXISTS "Users can insert their encryption keys" ON public.health_encryption_keys;
DROP POLICY IF EXISTS "Users can update their encryption keys" ON public.health_encryption_keys;
DROP POLICY IF EXISTS "Users can view their encryption keys" ON public.health_encryption_keys;

CREATE POLICY "Users can insert their encryption keys" ON public.health_encryption_keys FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their encryption keys" ON public.health_encryption_keys FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their encryption keys" ON public.health_encryption_keys FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_MEDICAL_RECORDS
DROP POLICY IF EXISTS "Users can delete their medical records" ON public.health_medical_records;
DROP POLICY IF EXISTS "Users can insert their medical records" ON public.health_medical_records;
DROP POLICY IF EXISTS "Users can update their medical records" ON public.health_medical_records;
DROP POLICY IF EXISTS "Users can view their medical records" ON public.health_medical_records;

CREATE POLICY "Users can delete their medical records" ON public.health_medical_records FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their medical records" ON public.health_medical_records FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their medical records" ON public.health_medical_records FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their medical records" ON public.health_medical_records FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_METRICS
DROP POLICY IF EXISTS "Users can delete their health metrics" ON public.health_metrics;
DROP POLICY IF EXISTS "Users can insert their health metrics" ON public.health_metrics;
DROP POLICY IF EXISTS "Users can update their health metrics" ON public.health_metrics;
DROP POLICY IF EXISTS "Users can view their health metrics" ON public.health_metrics;

CREATE POLICY "Users can delete their health metrics" ON public.health_metrics FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their health metrics" ON public.health_metrics FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their health metrics" ON public.health_metrics FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their health metrics" ON public.health_metrics FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_PRESCRIPTIONS
DROP POLICY IF EXISTS "Users can delete their prescriptions" ON public.health_prescriptions;
DROP POLICY IF EXISTS "Users can insert their prescriptions" ON public.health_prescriptions;
DROP POLICY IF EXISTS "Users can update their prescriptions" ON public.health_prescriptions;
DROP POLICY IF EXISTS "Users can view their prescriptions" ON public.health_prescriptions;

CREATE POLICY "Users can delete their prescriptions" ON public.health_prescriptions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their prescriptions" ON public.health_prescriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their prescriptions" ON public.health_prescriptions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their prescriptions" ON public.health_prescriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEALTH_REMINDERS
DROP POLICY IF EXISTS "Users can delete their health reminders" ON public.health_reminders;
DROP POLICY IF EXISTS "Users can insert their health reminders" ON public.health_reminders;
DROP POLICY IF EXISTS "Users can update their health reminders" ON public.health_reminders;
DROP POLICY IF EXISTS "Users can view their health reminders" ON public.health_reminders;

CREATE POLICY "Users can delete their health reminders" ON public.health_reminders FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their health reminders" ON public.health_reminders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their health reminders" ON public.health_reminders FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their health reminders" ON public.health_reminders FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- HEIR_ACCESS_TOKENS
DROP POLICY IF EXISTS "Heirs can view their tokens" ON public.heir_access_tokens;
DROP POLICY IF EXISTS "Owners can create tokens for their heirs" ON public.heir_access_tokens;
DROP POLICY IF EXISTS "Owners can view their tokens" ON public.heir_access_tokens;

CREATE POLICY "Heirs can view their tokens" ON public.heir_access_tokens FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM heirs h WHERE h.id = heir_access_tokens.heir_id AND h.heir_email = ((SELECT users.email FROM auth.users WHERE users.id = auth.uid()))::text));
CREATE POLICY "Owners can create tokens for their heirs" ON public.heir_access_tokens FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can view their tokens" ON public.heir_access_tokens FOR SELECT TO authenticated USING (auth.uid() = owner_id);

-- HEIRS
DROP POLICY IF EXISTS "Owners can add heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can delete their heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can update their heirs" ON public.heirs;
DROP POLICY IF EXISTS "Owners can view their heirs" ON public.heirs;

CREATE POLICY "Owners can add heirs" ON public.heirs FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can delete their heirs" ON public.heirs FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "Owners can update their heirs" ON public.heirs FOR UPDATE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "Owners can view their heirs" ON public.heirs FOR SELECT TO authenticated USING (auth.uid() = owner_id);

-- MEMORIES
DROP POLICY IF EXISTS "Authenticated users can create their own memories" ON public.memories;
DROP POLICY IF EXISTS "Heirs can view authorized memories" ON public.memories;
DROP POLICY IF EXISTS "Users can delete their own memories" ON public.memories;
DROP POLICY IF EXISTS "Users can update their own memories" ON public.memories;

CREATE POLICY "Authenticated users can create their own memories" ON public.memories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Heirs can view authorized memories" ON public.memories FOR SELECT TO authenticated
USING ((user_id IS NULL) OR (auth.uid() = user_id) OR (EXISTS (SELECT 1 FROM heirs WHERE heirs.owner_id = memories.user_id AND heirs.heir_email = ((SELECT users.email FROM auth.users WHERE users.id = auth.uid()))::text)));
CREATE POLICY "Users can delete their own memories" ON public.memories FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own memories" ON public.memories FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- PROFILES
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- PUSH_SUBSCRIPTIONS
DROP POLICY IF EXISTS "Users can create their own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.push_subscriptions;

CREATE POLICY "Users can create their own subscriptions" ON public.push_subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own subscriptions" ON public.push_subscriptions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own subscriptions" ON public.push_subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- REMINDERS
DROP POLICY IF EXISTS "Users can create their reminders" ON public.reminders;
DROP POLICY IF EXISTS "Users can delete their reminders" ON public.reminders;
DROP POLICY IF EXISTS "Users can update their reminders" ON public.reminders;
DROP POLICY IF EXISTS "Users can view their reminders" ON public.reminders;

CREATE POLICY "Users can create their reminders" ON public.reminders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their reminders" ON public.reminders FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their reminders" ON public.reminders FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their reminders" ON public.reminders FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ROUTINES
DROP POLICY IF EXISTS "Users can create their routines" ON public.routines;
DROP POLICY IF EXISTS "Users can delete their routines" ON public.routines;
DROP POLICY IF EXISTS "Users can update their routines" ON public.routines;
DROP POLICY IF EXISTS "Users can view their routines" ON public.routines;

CREATE POLICY "Users can create their routines" ON public.routines FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their routines" ON public.routines FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their routines" ON public.routines FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their routines" ON public.routines FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- SOCIAL_CONTENT
DROP POLICY IF EXISTS "System can insert social content" ON public.social_content;
DROP POLICY IF EXISTS "Users can delete their social content" ON public.social_content;
DROP POLICY IF EXISTS "Users can update their social content" ON public.social_content;
DROP POLICY IF EXISTS "Users can view their social content" ON public.social_content;

CREATE POLICY "System can insert social content" ON public.social_content FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their social content" ON public.social_content FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their social content" ON public.social_content FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their social content" ON public.social_content FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- SOCIAL_LINKS
DROP POLICY IF EXISTS "Users can create their social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can delete their social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can update their social links" ON public.social_links;
DROP POLICY IF EXISTS "Users can view their social links" ON public.social_links;

CREATE POLICY "Users can create their social links" ON public.social_links FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their social links" ON public.social_links FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their social links" ON public.social_links FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their social links" ON public.social_links FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- STORIES
DROP POLICY IF EXISTS "Users can create their own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can delete their own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can update their own stories" ON public.stories;
DROP POLICY IF EXISTS "Users can view their own stories" ON public.stories;

CREATE POLICY "Users can create their own stories" ON public.stories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own stories" ON public.stories FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own stories" ON public.stories FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own stories" ON public.stories FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- VIDEOS
DROP POLICY IF EXISTS "Users can create their own videos" ON public.videos;
DROP POLICY IF EXISTS "Users can delete their own videos" ON public.videos;
DROP POLICY IF EXISTS "Users can update their own videos" ON public.videos;
DROP POLICY IF EXISTS "Users can view their own videos" ON public.videos;

CREATE POLICY "Users can create their own videos" ON public.videos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own videos" ON public.videos FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own videos" ON public.videos FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own videos" ON public.videos FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- VOICE_SAMPLES
DROP POLICY IF EXISTS "Users can delete their voice samples" ON public.voice_samples;
DROP POLICY IF EXISTS "Users can insert their voice samples" ON public.voice_samples;
DROP POLICY IF EXISTS "Users can update their voice samples" ON public.voice_samples;
DROP POLICY IF EXISTS "Users can view their voice samples" ON public.voice_samples;

CREATE POLICY "Users can delete their voice samples" ON public.voice_samples FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their voice samples" ON public.voice_samples FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their voice samples" ON public.voice_samples FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view their voice samples" ON public.voice_samples FOR SELECT TO authenticated USING (auth.uid() = user_id);