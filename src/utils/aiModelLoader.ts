import { useState, useEffect } from "react";

// Gestisce il caricamento di modelli AI con fallback graceful

export const loadAIModel = async (modelUrl: string): Promise<any> => {
  try {
    if (!navigator.onLine) {
      console.warn('Offline: AI model loading skipped');
      return null;
    }

    if ((navigator as any).deviceMemory && (navigator as any).deviceMemory < 2) {
      console.warn('Low memory device: AI model loading skipped');
      return null;
    }

    const response = await fetch(modelUrl, {
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`Model fetch failed: ${response.status}`);
    }

    const modelData = await response.json();
    return modelData;
  } catch (error) {
    console.error('AI Model loading error (non-blocking):', error);
    return null;
  }
};

export const useAIModel = (modelUrl: string) => {
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      const result = await loadAIModel(modelUrl);
      if (!cancelled) {
        if (result) {
          setModel(result);
        } else {
          setError('Il modello AI non è disponibile al momento. Riprova più tardi.');
        }
        setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [modelUrl]);

  return { model, loading, error };
};
