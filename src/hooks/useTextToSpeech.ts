import { useState } from "react";
import { speakText, loadTTS, isTTSLoaded } from "@/lib/kokoro";

export function useTextToSpeech() {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(() => isTTSLoaded());
  const [error, setError] = useState<string | null>(null);

  async function loadModel() {
    if (isTTSLoaded()) { setIsModelLoaded(true); return; }
    setIsLoading(true);
    setError(null);
    try {
      await loadTTS();
      setIsModelLoaded(true);
    } catch (e: any) {
      setError(e.message ?? "Errore caricamento modello TTS");
    } finally {
      setIsLoading(false);
    }
  }

  async function speak(text: string, voiceId?: string) {
    setIsSpeaking(true);
    setError(null);
    try {
      await speakText(text, voiceId);
    } catch (e: any) {
      setError(e.message ?? "Errore sintesi vocale");
    } finally {
      setIsSpeaking(false);
    }
  }

  return { audioUrl, speak, isLoading, isSpeaking, isModelLoaded, loadModel, error };
}
