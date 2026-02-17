// src/hooks/useSpeechRecognition.ts
// Web Speech API hook — no external APIs, zero cost

import { useState, useRef, useCallback, useEffect } from "react";

export type RecognitionStatus =
  | "idle"
  | "listening"
  | "processing"
  | "paused"
  | "error";

export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: number;
  confidence: number;
  isFinal: boolean;
  language: string;
}

export interface SpeechRecognitionState {
  status: RecognitionStatus;
  transcript: string;
  interimTranscript: string;
  segments: TranscriptSegment[];
  error: string | null;
  isSupported: boolean;
  availableLanguages: string[];
  currentLanguage: string;
  confidence: number;
}

export interface SpeechRecognitionConfig {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
  autoRestart?: boolean;
}

const DEFAULT_CONFIG: Required<SpeechRecognitionConfig> = {
  language: "it-IT",
  continuous: true,
  interimResults: true,
  maxAlternatives: 3,
  autoRestart: true,
};

const LANGUAGES = [
  { code: "it-IT", name: "Italiano", flag: "🇮🇹" },
  { code: "en-US", name: "English (US)", flag: "🇺🇸" },
  { code: "en-GB", name: "English (UK)", flag: "🇬🇧" },
  { code: "es-ES", name: "Español", flag: "🇪🇸" },
  { code: "fr-FR", name: "Français", flag: "🇫🇷" },
  { code: "de-DE", name: "Deutsch", flag: "🇩🇪" },
  { code: "pt-BR", name: "Português", flag: "🇧🇷" },
  { code: "ru-RU", name: "Русский", flag: "🇷🇺" },
  { code: "ja-JP", name: "日本語", flag: "🇯🇵" },
  { code: "zh-CN", name: "中文", flag: "🇨🇳" },
  { code: "ar-SA", name: "العربية", flag: "🇸🇦" },
  { code: "hi-IN", name: "हिन्दी", flag: "🇮🇳" },
  { code: "ko-KR", name: "한국어", flag: "🇰🇷" },
  { code: "nl-NL", name: "Nederlands", flag: "🇳🇱" },
  { code: "pl-PL", name: "Polski", flag: "🇵🇱" },
  { code: "sv-SE", name: "Svenska", flag: "🇸🇪" },
  { code: "tr-TR", name: "Türkçe", flag: "🇹🇷" },
];

function generateSegmentId(): string {
  return `seg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useSpeechRecognition(config: SpeechRecognitionConfig = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  const [state, setState] = useState<SpeechRecognitionState>({
    status: "idle",
    transcript: "",
    interimTranscript: "",
    segments: [],
    error: null,
    isSupported:
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
    availableLanguages: LANGUAGES.map(l => l.code),
    currentLanguage: cfg.language,
    confidence: 0,
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isManualStopRef = useRef(false);
  const segmentsRef = useRef<TranscriptSegment[]>([]);

  useEffect(() => {
    if (!state.isSupported) return;

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = cfg.continuous;
    recognition.interimResults = cfg.interimResults;
    recognition.maxAlternatives = cfg.maxAlternatives;
    recognition.lang = cfg.language;

    recognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimText = "";
      let finalText = "";
      let maxConfidence = 0;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;

        if (result.isFinal) {
          finalText += transcript + " ";
          maxConfidence = Math.max(maxConfidence, confidence);

          const segment: TranscriptSegment = {
            id: generateSegmentId(),
            text: transcript.trim(),
            timestamp: Date.now(),
            confidence,
            isFinal: true,
            language: cfg.language,
          };
          segmentsRef.current.push(segment);
        } else {
          interimText += transcript;
        }
      }

      setState(s => ({
        ...s,
        transcript: s.transcript + finalText,
        interimTranscript: interimText,
        segments: [...segmentsRef.current],
        confidence: maxConfidence,
        status: "listening",
      }));
    };

    recognition.onstart = () => {
      setState(s => ({ ...s, status: "listening", error: null }));
    };

    recognition.onend = () => {
      if (!isManualStopRef.current && cfg.autoRestart && state.status === "listening") {
        restartTimeoutRef.current = setTimeout(() => {
          try {
            recognition.start();
          } catch (err) {
            console.warn("Recognition restart failed:", err);
          }
        }, 300);
      } else {
        setState(s => ({ ...s, status: "idle" }));
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const errorMsg = event.error === "no-speech"
        ? "Nessun parlato rilevato. Riprova."
        : event.error === "audio-capture"
        ? "Microfono non accessibile."
        : event.error === "not-allowed"
        ? "Permesso microfono negato."
        : event.error === "network"
        ? "Errore di rete (richiede connessione per alcune lingue)."
        : `Errore: ${event.error}`;

      setState(s => ({ ...s, status: "error", error: errorMsg }));

      if (["not-allowed", "service-not-allowed", "audio-capture"].includes(event.error)) {
        isManualStopRef.current = true;
      }
    };

    recognition.onaudiostart = () => {
      setState(s => ({ ...s, status: "listening" }));
    };

    recognition.onaudioend = () => {
      setState(s => ({ ...s, status: "processing" }));
    };

    return () => {
      if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
      try { recognition.abort(); } catch (_) {}
    };
  }, [cfg.language, cfg.continuous, cfg.interimResults, cfg.maxAlternatives, cfg.autoRestart]);

  const start = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      isManualStopRef.current = false;
      segmentsRef.current = [];
      setState(s => ({
        ...s, status: "listening", transcript: "", interimTranscript: "", segments: [], error: null,
      }));
      recognition.start();
    } catch {
      setState(s => ({ ...s, status: "error", error: "Impossibile avviare il riconoscimento vocale." }));
    }
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    isManualStopRef.current = true;
    if (restartTimeoutRef.current) { clearTimeout(restartTimeoutRef.current); restartTimeoutRef.current = null; }
    try { recognition.stop(); } catch (_) {}
    setState(s => ({ ...s, status: "idle", interimTranscript: "" }));
  }, []);

  const abort = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    isManualStopRef.current = true;
    if (restartTimeoutRef.current) { clearTimeout(restartTimeoutRef.current); restartTimeoutRef.current = null; }
    try { recognition.abort(); } catch (_) {}
    setState(s => ({ ...s, status: "idle", transcript: "", interimTranscript: "", segments: [], error: null }));
  }, []);

  const pause = useCallback(() => {
    stop();
    setState(s => ({ ...s, status: "paused" }));
  }, [stop]);

  const resume = useCallback(() => { start(); }, [start]);

  const changeLanguage = useCallback((lang: string) => {
    const wasListening = state.status === "listening";
    stop();
    setState(s => ({ ...s, currentLanguage: lang }));
    if (recognitionRef.current) { recognitionRef.current.lang = lang; }
    if (wasListening) { setTimeout(start, 300); }
  }, [state.status, start, stop]);

  const clearTranscript = useCallback(() => {
    segmentsRef.current = [];
    setState(s => ({ ...s, transcript: "", interimTranscript: "", segments: [] }));
  }, []);

  const getLanguageInfo = useCallback((code: string) => {
    return LANGUAGES.find(l => l.code === code) ?? null;
  }, []);

  return {
    state, start, stop, abort, pause, resume, changeLanguage, clearTranscript, getLanguageInfo,
    languages: LANGUAGES,
  };
}
