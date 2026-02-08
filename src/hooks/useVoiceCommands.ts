import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';

export type VoiceCommand = {
  phrases: string[];
  action: (transcript?: string) => void;
  description: string;
  category: 'navigazione' | 'dashboard' | 'azione' | 'timer' | 'comunicazione' | 'spesa';
};

interface UseVoiceCommandsOptions {
  commands: VoiceCommand[];
  enabled?: boolean;
  wakeWords?: string[];
}

export function useVoiceCommands({ commands, enabled = true, wakeWords = [] }: UseVoiceCommandsOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [isAwake, setIsAwake] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isActiveRef = useRef(enabled);
  const commandsRef = useRef(commands);
  const wakeWordsRef = useRef(wakeWords);
  const awakeRef = useRef(false);
  const awakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    commandsRef.current = commands;
  }, [commands]);

  useEffect(() => {
    wakeWordsRef.current = wakeWords;
  }, [wakeWords]);

  useEffect(() => {
    isActiveRef.current = enabled;
  }, [enabled]);

  const setAwakeState = useCallback((val: boolean) => {
    awakeRef.current = val;
    setIsAwake(val);
    if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
    if (val) {
      // Auto-sleep after 15 seconds of no command
      awakeTimeoutRef.current = setTimeout(() => {
        awakeRef.current = false;
        setIsAwake(false);
        toast.info('💤 Gemello in standby', { duration: 1500 });
      }, 15000);
    }
  }, []);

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
        if (!event.results[i].isFinal) continue;
        const transcript = event.results[i][0].transcript.toLowerCase().trim();

        const hasWakeWords = wakeWordsRef.current.length > 0;

        // Check for wake word in transcript
        if (hasWakeWords) {
          const wakeWordFound = wakeWordsRef.current.some(w => transcript.includes(w.toLowerCase()));
          
          if (wakeWordFound) {
            setAwakeState(true);
            toast.success('🟢 Gemello attivo! Dimmi cosa fare...', { duration: 2000 });
            
            // Check if there's also a command in the same transcript (e.g. "Luca metti un timer di 5 minuti")
            const afterWake = extractAfterWakeWord(transcript, wakeWordsRef.current);
            if (afterWake) {
              const matched = matchCommand(afterWake, commandsRef.current);
              if (matched) {
                setLastCommand(matched.phrase);
                toast.success(`Comando: "${matched.phrase}"`, { duration: 2000 });
                if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
                matched.command.action(afterWake);
                setAwakeState(false);
                return;
              }
            }
            continue;
          }

          // If not awake, ignore commands
          if (!awakeRef.current) continue;
        }

        // Match commands
        const matched = matchCommand(transcript, commandsRef.current);
        if (matched) {
          setLastCommand(matched.phrase);
          toast.success(`Comando: "${matched.phrase}"`, { duration: 2000 });
          if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
          matched.command.action(transcript);
          if (hasWakeWords) setAwakeState(false);
          return;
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
      if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
    };
  }, [setAwakeState]);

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
      setAwakeState(false);
    }
  }, [setAwakeState]);

  return { isListening, isSupported, isAwake, lastCommand, error, startListening, stopListening, commands };
}

function extractAfterWakeWord(transcript: string, wakeWords: string[]): string | null {
  for (const w of wakeWords) {
    const idx = transcript.toLowerCase().indexOf(w.toLowerCase());
    if (idx >= 0) {
      const after = transcript.slice(idx + w.length).trim();
      if (after.length > 2) return after;
    }
  }
  return null;
}

function matchCommand(transcript: string, commands: VoiceCommand[]): { command: VoiceCommand; phrase: string } | null {
  for (const cmd of commands) {
    for (const phrase of cmd.phrases) {
      if (transcript.includes(phrase.toLowerCase())) {
        return { command: cmd, phrase };
      }
    }
  }
  return null;
}
