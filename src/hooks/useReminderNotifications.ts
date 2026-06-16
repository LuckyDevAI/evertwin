import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePushNotifications } from './usePushNotifications';
import { useBackgroundTicker } from './useBackgroundTicker';
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from '@/lib/backgroundNotify';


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
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      
      // Compose the message
      const message = reminder.description 
        ? `Promemoria: ${reminder.title}. ${reminder.description}`
        : `Promemoria: ${reminder.title}`;

      // Request audio from edge function
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak-reminder`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ 
            text: message,
            userId: session.user.id 
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Errore generazione audio');
      }

      const data = await response.json();
      
      if (data.audioContent) {
        // Play using data URI
        const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        
        audio.onended = () => {
          setIsPlaying(false);
          audioRef.current = null;
        };

        audio.onerror = () => {
          setIsPlaying(false);
          audioRef.current = null;
        };

        await audio.play();

        // Show toast with voice indicator
        toast.success(reminder.title, {
          description: data.isClonedVoice 
            ? '🎙️ Parlando con la tua voce clonata...'
            : '🔊 Promemoria vocale',
          duration: 5000,
        });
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
  useEffect(() => {
    if (!reminders?.length) return;

    const checkReminders = () => {
      const now = new Date();
      
      for (const reminder of reminders) {
        const remindAt = new Date(reminder.remind_at);
        const lastTriggered = reminder.last_triggered_at 
          ? new Date(reminder.last_triggered_at) 
          : null;

        // Skip if already checked in this session
        if (checkedRemindersRef.current.has(reminder.id)) continue;

        // Check if reminder is due (within 1 minute window)
        const timeDiff = now.getTime() - remindAt.getTime();
        const isInWindow = timeDiff >= 0 && timeDiff < 60000;

        // For recurring reminders, check if it wasn't triggered today
        const shouldTrigger = reminder.recurrence_type === 'once'
          ? isInWindow && !lastTriggered
          : isInWindow && (!lastTriggered || 
              (now.getTime() - new Date(lastTriggered).getTime() > 60000));

        if (shouldTrigger) {
          checkedRemindersRef.current.add(reminder.id);
          triggerMutation.mutate(reminder.id);
          speakReminder(reminder);

          // Send push notification if subscribed
          if (isPushSubscribed) {
            sendPush(
              'EternyTwin – Promemoria',
              reminder.description
                ? `${reminder.title}: ${reminder.description}`
                : reminder.title
            );
          }

          // Fallback: browser notification API
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Gemello Digitale - Promemoria', {
              body: reminder.title,
              icon: '/favicon.ico',
              tag: reminder.id,
            });
          }
        }
      }
    };

    // Check immediately and then every 10 seconds
    checkReminders();
    const interval = setInterval(checkReminders, 10000);

    return () => clearInterval(interval);
  }, [reminders, speakReminder, triggerMutation]);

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
