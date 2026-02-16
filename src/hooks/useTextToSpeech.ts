import { useState, useCallback } from 'react';
import { speakText, loadTTS, isTTSLoaded } from '@/lib/kokoro';
import { useVoiceConfig } from '@/hooks/useVoiceConfig';

interface UseTextToSpeechReturn {
  speak: (text: string, voiceId?: string) => Promise<void>;
  isModelLoaded: boolean;
  isLoading: boolean;
  isSpeaking: boolean;
  loadModel: () => Promise<void>;
  error: string | null;
}

export function useTextToSpeech(): UseTextToSpeechReturn {
  const config = useVoiceConfig();
  const [isLoading, setIsLoading] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(() => isTTSLoaded());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadModel = useCallback(async () => {
    if (isTTSLoaded()) {
      setIsModelLoaded(true);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await loadTTS();
      setIsModelLoaded(true);
    } catch (e: any) {
      setError(e.message ?? 'Errore caricamento modello TTS');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const speak = useCallback(async (text: string, voiceId?: string) => {
    setIsSpeaking(true);
    setError(null);
    try {
      await speakText(text, voiceId);
    } catch (e: any) {
      setError(e.message ?? 'Errore sintesi vocale');
    } finally {
      setIsSpeaking(false);
    }
  }, []);

  return { speak, isModelLoaded, isLoading, isSpeaking, loadModel, error };
}
