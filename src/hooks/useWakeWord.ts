import { useState, useEffect, useCallback, useRef } from 'react';

interface UseWakeWordOptions {
  wakePhrase?: string;
  onWakeWord: () => void;
  enabled?: boolean;
}

export function useWakeWord({ 
  wakePhrase = 'ciao gemello', 
  onWakeWord, 
  enabled = true 
}: UseWakeWordOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isActiveRef = useRef(enabled);

  useEffect(() => {
    isActiveRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    // Check for browser support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      setError('Il riconoscimento vocale non è supportato in questo browser');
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
        console.log('Trascrizione:', transcript);
        
        if (transcript.includes(wakePhrase.toLowerCase())) {
          console.log('Wake word rilevato!');
          onWakeWord();
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Errore riconoscimento vocale:', event.error);
      if (event.error === 'not-allowed') {
        setError('Permesso microfono negato');
        setIsListening(false);
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        // Riavvia automaticamente in caso di errori non critici
        setTimeout(() => {
          if (isActiveRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              // Ignora errori di riavvio
            }
          }
        }, 1000);
      }
    };

    recognition.onend = () => {
      // Riavvia automaticamente se ancora attivo
      if (isActiveRef.current) {
        setTimeout(() => {
          if (isActiveRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              // Ignora errori di riavvio
            }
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
  }, [wakePhrase, onWakeWord]);

  const startListening = useCallback(async () => {
    if (!recognitionRef.current || !isSupported) return;

    try {
      // Richiedi permesso microfono
      await navigator.mediaDevices.getUserMedia({ audio: true });
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (err) {
      setError('Impossibile accedere al microfono');
      console.error('Errore accesso microfono:', err);
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      isActiveRef.current = false;
      recognitionRef.current.abort();
      setIsListening(false);
    }
  }, []);

  return {
    isListening,
    isSupported,
    error,
    startListening,
    stopListening,
  };
}
