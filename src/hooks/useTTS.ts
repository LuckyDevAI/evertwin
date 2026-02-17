import { useState, useRef, useCallback } from "react";
import { loadTTS, isTTSLoaded } from "@/lib/kokoro";

export type TTSState = "idle" | "loading" | "speaking" | "paused";

export function useTTS() {
  const [state, setState] = useState<TTSState>(() =>
    isTTSLoaded() ? "idle" : "idle"
  );
  const [isModelLoaded, setIsModelLoaded] = useState(() => isTTSLoaded());
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const pauseOffsetRef = useRef(0);
  const startTimeRef = useRef(0);

  const cleanup = useCallback(() => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch {}
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
  }, []);

  const loadModel = useCallback(async () => {
    if (isTTSLoaded()) { setIsModelLoaded(true); return; }
    setState("loading");
    setError(null);
    try {
      await loadTTS();
      setIsModelLoaded(true);
      setState("idle");
    } catch (e: any) {
      setError(e.message ?? "Errore caricamento modello TTS");
      setState("idle");
    }
  }, []);

  const speak = useCallback(async (text: string, voiceId?: string) => {
    setError(null);
    cleanup();
    pauseOffsetRef.current = 0;

    try {
      setState("loading");
      const tts = await loadTTS();
      setIsModelLoaded(true);

      const cfg = (await import("../config/voice-config.json")).default;
      const voice = voiceId ?? cfg.models.textToSpeech.defaultVoice;

      const result = await tts.generate(text, { voice: voice as any });

      const ctx = new AudioContext({ sampleRate: 24000 });
      audioCtxRef.current = ctx;

      const buffer = ctx.createBuffer(1, result.audio.length, 24000);
      buffer.copyToChannel(Float32Array.from(result.audio), 0);
      bufferRef.current = buffer;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0, 0);
      sourceRef.current = source;
      startTimeRef.current = ctx.currentTime;
      setState("speaking");

      source.onended = () => {
        if (state !== "paused") {
          setState("idle");
          pauseOffsetRef.current = 0;
        }
      };
    } catch (e: any) {
      setError(e.message ?? "Errore sintesi vocale");
      setState("idle");
    }
  }, [cleanup]);

  const pause = useCallback(() => {
    if (state !== "speaking" || !audioCtxRef.current || !sourceRef.current) return;

    const elapsed = audioCtxRef.current.currentTime - startTimeRef.current;
    pauseOffsetRef.current += elapsed;

    try { sourceRef.current.stop(); } catch {}
    sourceRef.current.disconnect();
    sourceRef.current = null;

    setState("paused");
  }, [state]);

  const resume = useCallback(() => {
    if (state !== "paused" || !audioCtxRef.current || !bufferRef.current) return;

    const ctx = audioCtxRef.current;
    const source = ctx.createBufferSource();
    source.buffer = bufferRef.current;
    source.connect(ctx.destination);
    source.start(0, pauseOffsetRef.current);
    sourceRef.current = source;
    startTimeRef.current = ctx.currentTime;
    setState("speaking");

    source.onended = () => {
      setState("idle");
      pauseOffsetRef.current = 0;
    };
  }, [state]);

  const stop = useCallback(() => {
    cleanup();
    pauseOffsetRef.current = 0;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    bufferRef.current = null;
    setState("idle");
  }, [cleanup]);

  return { speak, pause, resume, stop, state, isModelLoaded, loadModel, error };
}
