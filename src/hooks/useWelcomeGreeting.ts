import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { speakWithTwinVoice } from '@/lib/twinVoice';

export function useWelcomeGreeting() {
  const [isPlaying, setIsPlaying] = useState(false);
  const hasGreetedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const greetUser = async () => {
      // Solo una volta per sessione
      if (hasGreetedRef.current) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Controlla se già salutato in questa sessione
      const sessionKey = `welcomed_${user.id}_${new Date().toDateString()}`;
      if (sessionStorage.getItem(sessionKey)) return;

      hasGreetedRef.current = true;
      sessionStorage.setItem(sessionKey, 'true');

      try {
        setIsPlaying(true);

        const { audio } = await speakWithTwinVoice(
          'Ciao gemello Vero, come stiamo?',
          {
            onEnded: () => {
              setIsPlaying(false);
              audioRef.current = null;
            },
            onError: () => {
              setIsPlaying(false);
              audioRef.current = null;
            },
          },
        );

        if (audio) {
          audioRef.current = audio;
        } else {
          setIsPlaying(false);
        }
      } catch (error) {
        console.error('Errore saluto vocale:', error);
        setIsPlaying(false);
      }
    };

    // Piccolo delay per permettere il caricamento
    const timer = setTimeout(greetUser, 1500);
    return () => clearTimeout(timer);
  }, []);

  return { isPlaying };
}
