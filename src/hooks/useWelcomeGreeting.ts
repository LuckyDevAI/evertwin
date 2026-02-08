import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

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

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          setIsPlaying(false);
          return;
        }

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
              text: 'Ciao gemello Vero, come stiamo?',
              userId: user.id,
            }),
          }
        );

        if (!response.ok) {
          console.error('Errore generazione saluto:', response.status);
          setIsPlaying(false);
          return;
        }

        const data = await response.json();

        if (data.audioContent) {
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
