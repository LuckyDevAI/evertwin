import { useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';


export function useHealthReminderNotifications() {
  const { sendPush, isSubscribed } = usePushNotifications();
  const triggeredRef = useRef<Set<string>>(new Set());

  const { data: reminders } = useQuery({
    queryKey: ['active-health-reminders-push'],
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
    refetchInterval: 30000,
  });

  const checkReminders = useCallback(() => {
    if (!reminders?.length || !isSubscribed) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayStr = now.toISOString().split('T')[0];

    for (const reminder of reminders) {
      // Check day of week
      if (!reminder.days_of_week?.includes(currentDay)) continue;

      // Check date range
      if (reminder.start_date && todayStr < reminder.start_date) continue;
      if (reminder.end_date && todayStr > reminder.end_date) continue;

      // Check time match
      const remindTime = reminder.remind_time?.slice(0, 5);
      if (remindTime !== currentTime) continue;

      const triggerId = `health-${reminder.id}-${todayStr}-${remindTime}`;
      if (triggeredRef.current.has(triggerId)) continue;

      triggeredRef.current.add(triggerId);

      const typeLabel = reminder.reminder_type === 'medication' ? '💊 Farmaco'
        : reminder.reminder_type === 'injection' ? '💉 Iniezione'
        : '🏥 Controllo';

      sendPush(
        `${typeLabel} – Promemoria Salute`,
        `Ora di prendere il farmaco (${remindTime})`
      );

      // Browser notification fallback
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`${typeLabel} – Promemoria Salute`, {
          body: `Ora di prendere il farmaco (${remindTime})`,
          icon: '/pwa-icon-192.png',
          tag: triggerId,
        });
      }

      // Update last_triggered_at
      supabase
        .from('health_reminders')
        .update({ last_triggered_at: new Date().toISOString() })
        .eq('id', reminder.id)
        .then(() => {});
    }
  }, [reminders, isSubscribed, sendPush]);

  useEffect(() => {
    if (!reminders?.length) return;
    checkReminders();
    const interval = setInterval(checkReminders, 10000);
    return () => clearInterval(interval);
  }, [reminders, checkReminders]);
}
