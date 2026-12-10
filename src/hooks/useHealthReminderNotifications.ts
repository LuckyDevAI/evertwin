import { useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';


import { useTelfyAlertMode } from './useTelfyAlertMode';
import { deviceAlertQueryOptions, useDeviceAlertRefresh, useDeviceAlertDeadlines, useNativeAlertPlan } from './useDeviceAlertSchedule';
import { dailyAlertTimes, localDateKey } from '@/lib/deviceAlertSchedule';

export function useHealthReminderNotifications() {
  const { userId } = useTelfyAlertMode();
  const { sendPush, isSubscribed } = usePushNotifications();
  const triggeredRef = useRef<Set<string>>(new Set());

  const { data: reminders, refetch } = useQuery({
    queryKey: ['active-health-reminders-push', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('health_reminders')
        .select('id, reminder_type, remind_time, days_of_week, is_active, last_triggered_at, start_date, end_date')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (error) throw error;
      return data;
    },
    ...deviceAlertQueryOptions,
  });

  useDeviceAlertRefresh(refetch, !!userId, ['health-reminders']);
  useEffect(() => { triggeredRef.current.clear(); }, [userId]);

  const checkReminders = useCallback(() => {
    if (!userId || !reminders?.length) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayStr = localDateKey(now);

    for (const reminder of reminders) {
      if (!reminder.days_of_week?.includes(currentDay)) continue;
      if (reminder.start_date && todayStr < reminder.start_date) continue;
      if (reminder.end_date && todayStr > reminder.end_date) continue;

      const remindTime = reminder.remind_time?.slice(0, 5);
      if (remindTime !== currentTime) continue;

      const triggerId = `health-${reminder.id}-${todayStr}-${remindTime}`;
      if (triggeredRef.current.has(triggerId)) continue;

      triggeredRef.current.add(triggerId);

      const typeLabel = reminder.reminder_type === 'medication' ? '💊 Farmaco'
        : reminder.reminder_type === 'injection' ? '💉 Iniezione'
        : '🏥 Controllo';

      const title = `${typeLabel} – Promemoria Salute`;
      const body = `Ora di prendere il farmaco (${remindTime})`;

      if (isSubscribed) sendPush(title, body);

      showSystemNotification(title, body, { tag: triggerId, requireInteraction: true });
      playBeep(660, 600);
      vibrate([300, 150, 300]);

      supabase
        .from('health_reminders')
        .update({ last_triggered_at: new Date().toISOString() })
        .eq('id', reminder.id)
        .then(() => {});
    }
  }, [reminders, isSubscribed, sendPush, userId]);

  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  useBackgroundTicker(checkReminders, 10000, !!reminders?.length);
  useDeviceAlertDeadlines((reminders ?? []).flatMap(reminder => dailyAlertTimes(reminder.remind_time, reminder.days_of_week ?? [], Date.now(), reminder.start_date, reminder.end_date)), checkReminders, !!userId);
  useNativeAlertPlan('health', (reminders ?? []).flatMap(reminder => dailyAlertTimes(reminder.remind_time, reminder.days_of_week ?? [], Date.now(), reminder.start_date, reminder.end_date).map(at => ({
    key: reminder.id, at, title: 'Promemoria Salute', body: `Promemoria delle ${reminder.remind_time.slice(0, 5)}`,
  }))), !!userId);
}

