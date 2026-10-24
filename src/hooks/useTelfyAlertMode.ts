import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useTelfyAlertMode() {
  const [userId, setUserId] = useState<string | null>(null);
  const queries = useQueryClient();
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data: { session } }) => { if (alive) setUserId(session?.user.id ?? null); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (alive) setUserId(session?.user.id ?? null); });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  const query = useQuery({ queryKey: ['telfy-alert-mode', userId], enabled: !!userId, queryFn: async () => {
    if (!userId) return false;
    const { data, error } = await supabase.from('telfy_settings').select('reminders_enabled').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data?.reminders_enabled ?? false;
  } });
  useEffect(() => {
    const refresh = () => void queries.invalidateQueries({ queryKey: ['telfy-alert-mode', userId] });
    window.addEventListener('telfy:settings', refresh);
    return () => window.removeEventListener('telfy:settings', refresh);
  }, [queries, userId]);
  return { userId, enabled: !!userId && query.data === true, ready: !userId || query.isSuccess || query.isError };
}