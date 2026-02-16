import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useVoiceConfig } from '@/hooks/useVoiceConfig';

interface UseVoiceCloneReturn {
  cloneVoice: (sampleIds: string[]) => Promise<string | null>;
  isCloning: boolean;
  error: string | null;
  voiceId: string | null;
}

export function useVoiceClone(): UseVoiceCloneReturn {
  const config = useVoiceConfig();
  const [isCloning, setIsCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceId, setVoiceId] = useState<string | null>(null);

  const cloneVoice = useCallback(async (sampleIds: string[]): Promise<string | null> => {
    if (sampleIds.length < config.models.voiceClone.minSamples) {
      setError(`Servono almeno ${config.models.voiceClone.minSamples} campioni vocali`);
      return null;
    }

    setIsCloning(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('clone-voice', {
        body: { sampleIds },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      setVoiceId(data.voiceId);
      return data.voiceId;
    } catch (e: any) {
      setError(e.message ?? 'Errore clonazione vocale');
      return null;
    } finally {
      setIsCloning(false);
    }
  }, [config.models.voiceClone.minSamples]);

  return { cloneVoice, isCloning, error, voiceId };
}
