
-- 1. VAPID KEYS: Add explicit deny-all SELECT policy
CREATE POLICY "Deny all access to vapid keys"
ON public.vapid_keys
FOR ALL
TO public
USING (false);

-- 2. WEBAUTHN CHALLENGES: Fix DELETE policies - drop old public ones and recreate as authenticated
DROP POLICY IF EXISTS "Users can delete their own challenges" ON public.webauthn_challenges;
DROP POLICY IF EXISTS "Admins can delete any challenges" ON public.webauthn_challenges;

CREATE POLICY "Users can delete their own challenges"
ON public.webauthn_challenges
FOR DELETE
TO authenticated
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Admins can delete any challenges"
ON public.webauthn_challenges
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'));

-- 3. BLOCKED_USERS: Change from public to authenticated
DROP POLICY IF EXISTS "Users can manage own blocks" ON public.blocked_users;

CREATE POLICY "Users can manage own blocks"
ON public.blocked_users
FOR ALL
TO authenticated
USING (auth.uid() = blocker_id)
WITH CHECK (auth.uid() = blocker_id);

-- 4. CALENDAR_CONNECTIONS: Change from public to authenticated
DROP POLICY IF EXISTS "Users can create their own calendar connections" ON public.calendar_connections;
DROP POLICY IF EXISTS "Users can delete their own calendar connections" ON public.calendar_connections;
DROP POLICY IF EXISTS "Users can update their own calendar connections" ON public.calendar_connections;
DROP POLICY IF EXISTS "Users can view their own calendar connections" ON public.calendar_connections;

CREATE POLICY "Users can view their own calendar connections" ON public.calendar_connections FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own calendar connections" ON public.calendar_connections FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own calendar connections" ON public.calendar_connections FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own calendar connections" ON public.calendar_connections FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 5. CATEGORIES: Change from public to authenticated
DROP POLICY IF EXISTS "Users can create their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can delete their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can update their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can view their own categories" ON public.categories;

CREATE POLICY "Users can view their own categories" ON public.categories FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own categories" ON public.categories FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own categories" ON public.categories FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 6. GROCERY_ITEMS: Change from public to authenticated
DROP POLICY IF EXISTS "Users can delete their own grocery items" ON public.grocery_items;
DROP POLICY IF EXISTS "Users can insert their own grocery items" ON public.grocery_items;
DROP POLICY IF EXISTS "Users can update their own grocery items" ON public.grocery_items;
DROP POLICY IF EXISTS "Users can view their own grocery items" ON public.grocery_items;

CREATE POLICY "Users can view their own grocery items" ON public.grocery_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own grocery items" ON public.grocery_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own grocery items" ON public.grocery_items FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own grocery items" ON public.grocery_items FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 7. FAQ_CONVERSATIONS: Change from public to authenticated
DROP POLICY IF EXISTS "Users can manage their FAQ conversations" ON public.faq_conversations;

CREATE POLICY "Users can manage their FAQ conversations"
ON public.faq_conversations
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 8. BLOG_REPORTS: Change INSERT from public to authenticated
DROP POLICY IF EXISTS "Users can create reports" ON public.blog_reports;
DROP POLICY IF EXISTS "Users can view own reports" ON public.blog_reports;

CREATE POLICY "Users can create reports" ON public.blog_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Users can view own reports" ON public.blog_reports FOR SELECT TO authenticated USING (auth.uid() = reporter_id OR has_role(auth.uid(), 'admin'));

-- 9. FAQ_ENTRIES: Change read from public to authenticated
DROP POLICY IF EXISTS "Anyone authenticated can read FAQ entries" ON public.faq_entries;

CREATE POLICY "Anyone authenticated can read FAQ entries"
ON public.faq_entries
FOR SELECT
TO authenticated
USING (true);

-- 10. LM tables: Change from public to authenticated
DROP POLICY IF EXISTS "Users own conversations" ON public.lm_conversations;
CREATE POLICY "Users own conversations" ON public.lm_conversations FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users own messages via conversation" ON public.lm_messages;
CREATE POLICY "Users own messages via conversation" ON public.lm_messages FOR ALL TO authenticated USING (conversation_id IN (SELECT id FROM lm_conversations WHERE user_id = auth.uid())) WITH CHECK (conversation_id IN (SELECT id FROM lm_conversations WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Users own settings" ON public.lm_settings;
CREATE POLICY "Users own settings" ON public.lm_settings FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 11. QWEN3 tables: Change from public to authenticated
DROP POLICY IF EXISTS "sessions_owner" ON public.qwen3_sessions;
CREATE POLICY "sessions_owner" ON public.qwen3_sessions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "messages_owner" ON public.qwen3_messages;
CREATE POLICY "messages_owner" ON public.qwen3_messages FOR ALL TO authenticated USING (session_id IN (SELECT id FROM qwen3_sessions WHERE user_id = auth.uid())) WITH CHECK (session_id IN (SELECT id FROM qwen3_sessions WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "settings_owner" ON public.qwen3_settings;
CREATE POLICY "settings_owner" ON public.qwen3_settings FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
