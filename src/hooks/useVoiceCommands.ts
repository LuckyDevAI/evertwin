import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';

export type VoiceCommand = {
  phrases: string[];
  action: () => void;
  description: string;
  category: 'navigazione' | 'dashboard' | 'azione';
};

interface UseVoiceCommandsOptions {
  commands: VoiceCommand[];
  enabled?: boolean;
}

export function useVoiceCommands({ commands, enabled = true }: UseVoiceCommandsOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isActiveRef = useRef(enabled);
  const commandsRef = useRef(commands);

  useEffect(() => {
    commandsRef.current = commands;
  }, [commands]);

  useEffect(() => {
    isActiveRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }
    setIsSupported(true);

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'it-IT';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (!isActiveRef.current) return;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase().trim();

        for (const cmd of commandsRef.current) {
          for (const phrase of cmd.phrases) {
            if (transcript.includes(phrase.toLowerCase())) {
              setLastCommand(phrase);
              toast.success(`Comando: "${phrase}"`, { duration: 2000 });
              
              if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
              
              cmd.action();
              return;
            }
          }
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setError('Permesso microfono negato');
        setIsListening(false);
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setTimeout(() => {
          if (isActiveRef.current && recognitionRef.current) {
            try { recognitionRef.current.start(); } catch {}
          }
        }, 1000);
      }
    };

    recognition.onend = () => {
      if (isActiveRef.current) {
        setTimeout(() => {
          if (isActiveRef.current && recognitionRef.current) {
            try { recognitionRef.current.start(); } catch {}
          }
        }, 100);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  const startListening = useCallback(async () => {
    if (!recognitionRef.current || !isSupported) return;
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      isActiveRef.current = true;
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch {
      setError('Impossibile accedere al microfono');
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      isActiveRef.current = false;
      recognitionRef.current.abort();
      setIsListening(false);
    }
  }, []);

  return { isListening, isSupported, lastCommand, error, startListening, stopListening, commands };
}
