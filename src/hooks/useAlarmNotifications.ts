import { useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';


interface ActiveAlarm {
  id: string;
  title: string;
  alarm_time: string;
  days_of_week: number[];
  is_active: boolean;
}

export function useAlarmNotifications() {
  const { sendPush, isSubscribed } = usePushNotifications();
  const triggeredRef = useRef<Set<string>>(new Set());

  const { data: alarms } = useQuery({
    queryKey: ['active-alarms-push'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('alarms')
        .select('id, title, alarm_time, days_of_week, is_active')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (error) throw error;
      return data as ActiveAlarm[];
    },
    refetchInterval: 30000,
  });

  const checkAlarms = useCallback(() => {
    if (!alarms?.length || !isSubscribed) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayKey = now.toISOString().split('T')[0];

    for (const alarm of alarms) {
      if (!alarm.days_of_week?.includes(currentDay)) continue;

      const alarmTime = alarm.alarm_time.slice(0, 5);
      if (alarmTime !== currentTime) continue;

      const triggerId = `${alarm.id}-${todayKey}-${alarmTime}`;
      if (triggeredRef.current.has(triggerId)) continue;

      triggeredRef.current.add(triggerId);
      sendPush(`⏰ ${alarm.title}`, `Sveglia delle ${alarmTime}`);

      // Browser notification fallback
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`⏰ ${alarm.title}`, {
          body: `Sveglia delle ${alarmTime}`,
          icon: '/pwa-icon-192.png',
          tag: triggerId,
        });
      }
    }
  }, [alarms, isSubscribed, sendPush]);

  useEffect(() => {
    if (!alarms?.length) return;
    checkAlarms();
    const interval = setInterval(checkAlarms, 10000);
    return () => clearInterval(interval);
  }, [alarms, checkAlarms]);
}
