import { useState, useCallback } from 'react';
import { transcribeAudio, loadSTT, isSTTLoaded } from '@/lib/whisper';
import { useVoiceConfig } from '@/hooks/useVoiceConfig';

interface UseSpeechToTextReturn {
  transcribe: (audio: Float32Array) => Promise<string>;
  isModelLoaded: boolean;
  isLoading: boolean;
  loadModel: () => Promise<void>;
  error: string | null;
}

export function useSpeechToText(): UseSpeechToTextReturn {
  const config = useVoiceConfig();
  const [isLoading, setIsLoading] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(() => isSTTLoaded());
  const [error, setError] = useState<string | null>(null);

  const loadModel = useCallback(async () => {
    if (isSTTLoaded()) {
      setIsModelLoaded(true);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await loadSTT();
      setIsModelLoaded(true);
    } catch (e: any) {
      setError(e.message ?? 'Errore caricamento modello STT');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const transcribe = useCallback(async (audio: Float32Array): Promise<string> => {
    if (!isSTTLoaded()) {
      await loadModel();
    }
    return transcribeAudio(audio);
  }, [loadModel]);

  return { transcribe, isModelLoaded, isLoading, loadModel, error };
}
