import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';
import { speakWithTwinVoice } from '@/lib/twinVoice';


interface Reminder {
  id: string;
  title: string;
  description: string | null;
  remind_at: string;
  recurrence_type: string;
  is_active: boolean;
  last_triggered_at: string | null;
}

export function useReminderNotifications() {
  const queryClient = useQueryClient();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const checkedRemindersRef = useRef<Set<string>>(new Set());
  const { sendPush, isSubscribed: isPushSubscribed } = usePushNotifications();
  const {data:telfyOwnsReminders=false}=useQuery({
    queryKey:['telfy-reminder-mode'],
    queryFn:async()=>{
      const {data:{user}}=await supabase.auth.getUser();if(!user)return false;
      const {data}=await supabase.from('telfy_settings').select('reminders_enabled').eq('user_id',user.id).maybeSingle();
      return data?.reminders_enabled??false;
    },
  });
  useEffect(()=>{
    const refresh=()=>void queryClient.invalidateQueries({queryKey:['telfy-reminder-mode']});
    window.addEventListener('telfy:settings',refresh);
    return ()=>window.removeEventListener('telfy:settings',refresh);
  },[queryClient]);

  // Fetch active reminders
  const { data: reminders } = useQuery({
    queryKey: ['active-reminders'],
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
    refetchInterval: 30000, // Check every 30 seconds
  });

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
    if(telfyOwnsReminders)return; // Telfy waits for an explicit answer before speaking.
    if (!reminders?.length) return;
    const now = new Date();

    for (const reminder of reminders) {
      const remindAt = new Date(reminder.remind_at);
      const lastTriggered = reminder.last_triggered_at
        ? new Date(reminder.last_triggered_at)
        : null;

      if (checkedRemindersRef.current.has(reminder.id)) continue;

      const timeDiff = now.getTime() - remindAt.getTime();
      const isInWindow = timeDiff >= 0 && timeDiff < 60000;

      const shouldTrigger = reminder.recurrence_type === 'once'
        ? isInWindow && !lastTriggered
        : isInWindow && (!lastTriggered ||
            (now.getTime() - new Date(lastTriggered).getTime() > 60000));

      if (shouldTrigger) {
        checkedRemindersRef.current.add(reminder.id);
        triggerMutation.mutate(reminder.id);
        speakReminder(reminder);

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
  }, [reminders, speakReminder, triggerMutation, isPushSubscribed, sendPush,telfyOwnsReminders]);

  useBackgroundTicker(checkReminders, 10000, !!reminders?.length);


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
