import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TELFY_ALERT_CATEGORIES, readTelfyAlertPreferences } from '../../supabase/functions/_shared/telfy-alerts';
import { deviceAlertQueryOptions, useDeviceAlertRefresh } from './useDeviceAlertSchedule';

export function useTelfyAlertMode() {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data: { session } }) => { if (alive) setUserId(session?.user.id ?? null); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (alive) setUserId(session?.user.id ?? null); });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);
  const query = useQuery({ queryKey: ['telfy-alert-mode', userId], enabled: !!userId, ...deviceAlertQueryOptions, refetchOnMount: true, queryFn: async () => {
    if (!userId) return null;
    const { data, error } = await supabase.from('telfy_settings').select('reminders_enabled, alert_preferences').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data;
  } });
  useDeviceAlertRefresh(() => query.refetch({ cancelRefetch: false }), !!userId, []);
  const enabled = !!userId && query.data?.reminders_enabled === true;
  const preferences = readTelfyAlertPreferences(query.data?.alert_preferences);
  const atEvent = Object.fromEntries(TELFY_ALERT_CATEGORIES.map(category => [category, enabled && preferences[category].includes(0)])) as Record<typeof TELFY_ALERT_CATEGORIES[number], boolean>;
  return { userId, enabled, atEvent, ready: !userId || query.isSuccess || query.isError };
}