import { useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';
import { useTelfyAlertMode } from './useTelfyAlertMode';
import { deviceAlertQueryOptions, useDeviceAlertRefresh, useDeviceAlertDeadlines, useNativeAlertPlan } from './useDeviceAlertSchedule';
import { dailyAlertTimes, localDateKey } from '@/lib/deviceAlertSchedule';


interface ActiveAlarm {
  id: string;
  title: string;
  alarm_time: string;
  days_of_week: number[];
  is_active: boolean;
}

export function useAlarmNotifications() {
  const telfy = useTelfyAlertMode();
  const { sendPush, isSubscribed } = usePushNotifications();
  const triggeredRef = useRef<Set<string>>(new Set());

  const { data: alarms, refetch } = useQuery({
    queryKey: ['active-alarms-push', telfy.userId],
    enabled: !!telfy.userId,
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
    ...deviceAlertQueryOptions,
  });

  useDeviceAlertRefresh(refetch, !!telfy.userId, ['alarms']);
  useEffect(() => { triggeredRef.current.clear(); }, [telfy.userId]);

  const checkAlarms = useCallback(() => {
    if (!telfy.userId || !telfy.ready || telfy.atEvent.alarm) return;
    if (!alarms?.length) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayKey = localDateKey(now);

    for (const alarm of alarms) {
      if (!alarm.days_of_week?.includes(currentDay)) continue;

      const alarmTime = alarm.alarm_time.slice(0, 5);
      if (alarmTime !== currentTime) continue;

      const triggerId = `${alarm.id}-${todayKey}-${alarmTime}`;
      if (triggeredRef.current.has(triggerId)) continue;

      triggeredRef.current.add(triggerId);

      if (isSubscribed) sendPush(`⏰ ${alarm.title}`, `Sveglia delle ${alarmTime}`);

      // Notifica di sistema + suono + vibrazione (funzionano anche in background)
      showSystemNotification(`⏰ ${alarm.title}`, `Sveglia delle ${alarmTime}`, {
        tag: triggerId,
        requireInteraction: true,
      });
      playBeep(880, 800);
      vibrate([400, 200, 400, 200, 400]);
    }
  }, [alarms, isSubscribed, sendPush, telfy.userId, telfy.ready, telfy.atEvent.alarm]);

  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  useBackgroundTicker(checkAlarms, 10000, !!alarms?.length);
  useDeviceAlertDeadlines((alarms ?? []).flatMap(alarm => dailyAlertTimes(alarm.alarm_time, alarm.days_of_week ?? [])), checkAlarms, !!telfy.userId);
  useNativeAlertPlan('alarms', (alarms ?? []).flatMap(alarm => dailyAlertTimes(alarm.alarm_time, alarm.days_of_week ?? []).map(at => ({
    key: alarm.id, at, title: `⏰ ${alarm.title}`, body: `Sveglia delle ${alarm.alarm_time.slice(0, 5)}`,
  }))), !!telfy.userId && telfy.ready && !telfy.atEvent.alarm);
}

