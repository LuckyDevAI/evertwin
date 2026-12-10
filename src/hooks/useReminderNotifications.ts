import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';
import { speakWithTwinVoice } from '@/lib/twinVoice';
import { useTelfyAlertMode } from './useTelfyAlertMode';
import { deviceAlertQueryOptions, useDeviceAlertRefresh, useDeviceAlertDeadlines, useNativeAlertPlan } from './useDeviceAlertSchedule';
import { localDateKey, reminderAlertTimes } from '@/lib/deviceAlertSchedule';


interface Reminder {
  id: string;
  title: string;
  description: string | null;
  remind_at: string;
  recurrence_type: string;
  recurrence_days?: number[] | null;
  is_active: boolean;
  last_triggered_at: string | null;
}

export function useReminderNotifications() {
  const queryClient = useQueryClient();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const checkedRemindersRef = useRef<Set<string>>(new Set());
  const { sendPush, isSubscribed: isPushSubscribed } = usePushNotifications();
  const telfy = useTelfyAlertMode();

  // Fetch active reminders
  const { data: reminders, refetch } = useQuery({
    queryKey: ['active-reminders', telfy.userId],
    enabled: !!telfy.userId,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (error) throw error;
      return data as Reminder[];
    },
    ...deviceAlertQueryOptions,
  });

  useDeviceAlertRefresh(refetch, !!telfy.userId, ['reminders']);
  useEffect(() => { checkedRemindersRef.current.clear(); }, [telfy.userId]);

  // Mark reminder as triggered
  const triggerMutation = useMutation({
    mutationFn: async (reminderId: string) => {
      const { error } = await supabase
        .from('reminders')
        .update({ last_triggered_at: new Date().toISOString() })
        .eq('id', reminderId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-reminders'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  // Speak reminder using cloned voice
  const speakReminder = useCallback(async (reminder: Reminder) => {
    if (isPlaying) return;

    try {
      setIsPlaying(true);
      
      // Compose the message
      const message = reminder.description 
        ? `Promemoria: ${reminder.title}. ${reminder.description}`
        : `Promemoria: ${reminder.title}`;

      const { audio, usedClonedVoice } = await speakWithTwinVoice(message, {
        onEnded: () => {
          setIsPlaying(false);
          audioRef.current = null;
        },
        onError: () => {
          setIsPlaying(false);
          audioRef.current = null;
        },
      });

      if (audio) {
        audioRef.current = audio;

        // Show toast with voice indicator
        toast.success(reminder.title, {
          description: usedClonedVoice
            ? '🎙️ Parlando con la tua voce clonata...'
            : '🔊 Promemoria vocale',
          duration: 5000,
        });
      } else {
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Error speaking reminder:', error);
      setIsPlaying(false);
      
      // Fallback: show toast only
      toast.info(reminder.title, {
        description: reminder.description || 'È ora!',
        duration: 10000,
      });
    }
  }, [isPlaying]);

  // Check for due reminders
  const checkReminders = useCallback(() => {
    if(!telfy.userId || !telfy.ready || telfy.atEvent.reminder)return;
    if (!reminders?.length) return;
    const now = new Date();

    for (const reminder of reminders) {
      const key = `${reminder.id}:${localDateKey(now)}`;
      if (checkedRemindersRef.current.has(key)) continue;
      const shouldTrigger = reminderAlertTimes([reminder], now.getTime()).some(at => at <= now.getTime());

      if (shouldTrigger) {
        checkedRemindersRef.current.add(key);
        triggerMutation.mutate(reminder.id);
        // Telfy still speaks only after an answer, even when only prealerts are selected.
        if (!telfy.enabled) speakReminder(reminder);

        const body = reminder.description
          ? `${reminder.title}: ${reminder.description}`
          : reminder.title;

        if (isPushSubscribed) sendPush('EternyTwin – Promemoria', body);

        showSystemNotification('Gemello AGI – Promemoria', body, {
          tag: reminder.id,
          requireInteraction: true,
        });
        playBeep(720, 500);
        vibrate([200, 100, 200]);
      }
    }
  }, [reminders, speakReminder, triggerMutation, isPushSubscribed, sendPush,telfy.userId,telfy.ready,telfy.enabled,telfy.atEvent.reminder]);

  useBackgroundTicker(checkReminders, 10000, !!reminders?.length);
  useDeviceAlertDeadlines(reminderAlertTimes(reminders ?? []), checkReminders, !!telfy.userId);
  // Telfy-owned reminders are delivered by Telfy's call queue, never twice.
  useNativeAlertPlan('reminders', (reminders ?? []).flatMap(r => reminderAlertTimes([r]).map(at => ({
    key: r.id, at, title: 'Gemello AGI – Promemoria', body: r.description ? `${r.title}: ${r.description}` : r.title,
  }))), !!telfy.userId && telfy.ready && !telfy.atEvent.reminder);


  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Stop audio function
  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setIsPlaying(false);
    }
  }, []);

  return {
    isPlaying,
    stopSpeaking,
    speakReminder,
  };
}
