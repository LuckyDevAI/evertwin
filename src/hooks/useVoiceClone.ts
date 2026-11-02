// src/hooks/useVoiceClone.ts
// Main orchestration hook for Voice Clone Agent — no external APIs

import { useState, useRef, useCallback, useEffect } from "react";
import { analyzeVoice, type VoiceProfile } from "@/utils/voiceAnalyzer";
import { applyVoiceProfileToBuffer, audioBufferToWav } from "@/utils/voiceTransformer";
import {
  saveProfile, listProfiles,
  deleteProfile, profileCount,
} from "@/utils/voiceProfileStore";
import { isMicPermissionDenied, micErrorMessage } from "@/lib/microphonePermission";
import { pullVoiceProfiles, pushVoiceProfiles } from "@/lib/voiceProfileSync";
import { supabase } from "@/integrations/supabase/client";
import { isOpenVoiceEnabled, isOpenVoiceNotConfigured, synthesizeWithOpenVoice } from "@/lib/openVoice";
import voiceConfig from "@/config/voice-config.json";
import { ELEVENLABS_TTS_ENABLED } from '../../supabase/functions/_shared/voice-provider-policy';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RecordingStatus =
  | "idle"
  | "recording"
  | "processing"
  | "ready"
  | "error";

export type PlaybackStatus =
  | "idle"
  | "generating"
  | "transforming"
  | "playing"
  | "error";

export interface WaveformData {
  timeDomain:    Float32Array;
  frequencyData: Uint8Array;
}

export interface VoiceCloneState {
  recordingStatus:  RecordingStatus;
  playbackStatus:   PlaybackStatus;
  profiles:         VoiceProfile[];
  activeProfileId:  string | null;
  recordingSeconds: number;
  analysisProgress: number;        // 0-100
  error:            string | null;
  waveform:         WaveformData | null;
  lastOutputUrl:    string | null; // object URL of the last generated WAV
  profileCount:     number;
  micDenied:        boolean;       // permesso microfono bloccato dall'utente
}

const MIN_RECORDING_SEC = 5;
const MAX_RECORDING_SEC = 120;

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useVoiceClone() {
  const [state, setState] = useState<VoiceCloneState>({
    recordingStatus:  "idle",
    playbackStatus:   "idle",
    profiles:         [],
    activeProfileId:  null,
    recordingSeconds: 0,
    analysisProgress: 0,
    error:            null,
    waveform:         null,
    lastOutputUrl:    null,
    profileCount:     0,
    micDenied:        false,
  });

  const mediaRecorderRef  = useRef<MediaRecorder | null>(null);
  const audioChunksRef    = useRef<Blob[]>([]);
  const streamRef         = useRef<MediaStream | null>(null);
  const timerRef          = useRef<ReturnType<typeof setInterval> | null>(null);
  const analyserRef       = useRef<AnalyserNode | null>(null);
  const audioCtxRef       = useRef<AudioContext | null>(null);
  const animFrameRef      = useRef<number>(0);
  const currentProfileRef = useRef<VoiceProfile | null>(null);
  const outputUrlRef      = useRef<string | null>(null);

  // ── Load profiles on mount ─────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      // Restore the account's voice profiles (new device / reinstall) first.
      await pullVoiceProfiles();
      const profiles = await listProfiles();
      const count    = await profileCount();
      const latestProfile = [...profiles].sort(
        (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
      )[0];
      setState(s => ({
        ...s,
        profiles,
        profileCount: count,
        activeProfileId: s.activeProfileId ?? latestProfile?.id ?? null,
      }));
    };
    load();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      cancelAnimationFrame(animFrameRef.current);
      stopStream();
    };
  }, []);

  // ── Sync activeProfile ref ─────────────────────────────────────────────────
  useEffect(() => {
    if (state.activeProfileId) {
      const found = state.profiles.find(p => p.id === state.activeProfileId) ?? null;
      currentProfileRef.current = found;
    } else {
      currentProfileRef.current = null;
    }
  }, [state.activeProfileId, state.profiles]);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const setErr = (msg: string) => setState(s => ({ ...s, error: msg, recordingStatus: "error" }));

  function stopStream() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }

  function startWaveformLoop(analyser: AnalyserNode) {
    const timeDomain    = new Float32Array(analyser.fftSize);
    const frequencyData = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getFloatTimeDomainData(timeDomain);
      analyser.getByteFrequencyData(frequencyData);
      setState(s => ({
        ...s,
        waveform: {
          timeDomain:    Float32Array.from(timeDomain),
          frequencyData: Uint8Array.from(frequencyData),
        },
      }));
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
  }

  // ─── Recording ──────────────────────────────────────────────────────────────

  const startRecording = useCallback(async () => {
    try {
      setState(s => ({ ...s, error: null, micDenied: false, recordingSeconds: 0, analysisProgress: 0 }));

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate:       44100,
          channelCount:     1,
        },
      });
      streamRef.current = stream;

      // Set up real-time waveform
      const ctx      = new AudioContext({ sampleRate: 44100 });
      audioCtxRef.current = ctx;
      const source   = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;
      startWaveformLoop(analyser);

      // MediaRecorder
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/ogg;codecs=opus";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.start(100);

      // Timer
      let seconds = 0;
      timerRef.current = setInterval(() => {
        seconds++;
        setState(s => ({ ...s, recordingSeconds: seconds }));
        if (seconds >= MAX_RECORDING_SEC) stopRecording();
      }, 1000);

      setState(s => ({ ...s, recordingStatus: "recording" }));
    } catch (err) {
      const denied = isMicPermissionDenied(err);
      setState(s => ({
        ...s,
        error: micErrorMessage(err),
        recordingStatus: "error",
        micDenied: denied,
      }));
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (!mediaRecorderRef.current) return;

    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    cancelAnimationFrame(animFrameRef.current);

    const recorder = mediaRecorderRef.current;
    recorder.onstop = async () => {
      setState(s => ({ ...s, recordingStatus: "processing", analysisProgress: 10 }));
      const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType });
      stopStream();
      audioCtxRef.current?.close();
      audioCtxRef.current = null;

      try {
        setState(s => ({ ...s, analysisProgress: 30 }));
        const arrayBuffer = await blob.arrayBuffer();
        const decodeCtx   = new AudioContext({ sampleRate: 44100 });
        const audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
        decodeCtx.close();

        setState(s => ({ ...s, analysisProgress: 60 }));
        const wavBlob = audioBufferToWav(audioBuffer);

        setState(s => ({ ...s, analysisProgress: 80 }));
        setState(s => ({
          ...s,
          recordingStatus:  "ready",
          analysisProgress: 100,
          lastOutputUrl: URL.createObjectURL(wavBlob),
        }));
        // Store the decoded buffer for analysis
        (window as any).__vcTempBuffer = audioBuffer;
        (window as any).__vcTempBlob   = wavBlob;
      } catch (err) {
        setErr(`Errore decodifica audio: ${(err as Error).message}`);
      }
    };

    recorder.stop();
    mediaRecorderRef.current = null;
  }, []);

  // ─── Profile management ──────────────────────────────────────────────────────

  const createProfile = useCallback(async (name: string) => {
    const buffer: AudioBuffer | undefined = (window as any).__vcTempBuffer;
    const blob: Blob | undefined          = (window as any).__vcTempBlob;
    if (!buffer) { setErr("Nessuna registrazione disponibile."); return; }

    try {
      setState(s => ({ ...s, recordingStatus: "processing", analysisProgress: 20 }));
      const profile = await analyzeVoice(buffer, name.trim() || `Voce ${Date.now()}`, blob);
      setState(s => ({ ...s, analysisProgress: 70 }));
      await saveProfile(profile);
      void pushVoiceProfiles();
      const profiles = await listProfiles();
      setState(s => ({
        ...s,
        profiles,
        profileCount:    profiles.length,
        activeProfileId: profile.id,
        recordingStatus: "idle",
        analysisProgress: 100,
        error: null,
      }));
      delete (window as any).__vcTempBuffer;
      delete (window as any).__vcTempBlob;
    } catch (err) {
      setErr(`Analisi fallita: ${(err as Error).message}`);
    }
  }, []);

  const selectProfile = useCallback((id: string | null) => {
    setState(s => ({ ...s, activeProfileId: id, error: null }));
  }, []);

  const removeProfile = useCallback(async (id: string) => {
    await deleteProfile(id);
    void pushVoiceProfiles();
    const profiles = await listProfiles();
    setState(s => ({
      ...s,
      profiles,
      profileCount:    profiles.length,
      activeProfileId: s.activeProfileId === id ? (profiles[0]?.id ?? null) : s.activeProfileId,
    }));
  }, []);

  // ─── TTS + Voice Clone synthesis ─────────────────────────────────────────────
  // Pipeline:
  //   1. Call ElevenLabs via edge function (eleven_multilingual_v2 speaks Italian natively)
  //   2. Decode MP3 → AudioBuffer
  //   3. Apply voice clone profile (pitch shift + formant EQ) from the user's recording
  //   4. Encode → WAV → play
  //
  // This avoids Kokoro's English-only voices (am_michael, af_heart) which caused
  // the American accent issue even after transformation.

  const speakWithClone = useCallback(async (text: string) => {
    const profile = currentProfileRef.current;
    if (!profile) { setErr("Nessun profilo vocale selezionato."); return; }
    if (!text.trim()) return;

    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }

    setState(s => ({ ...s, playbackStatus: "generating", error: null }));

    try {
      // Step 0: se il connettore open-source è abilitato, prova prima quello.
      // Se non è configurato lato backend (503) o fallisce, si ripiega su ElevenLabs.
      if (isOpenVoiceEnabled(voiceConfig)) {
        try {
          const maxLen = voiceConfig.features.openSourceConnector.maxTextLength;
          const blob = await synthesizeWithOpenVoice(text, maxLen);
          const outputUrl = URL.createObjectURL(blob);
          outputUrlRef.current = outputUrl;
          setState(s => ({ ...s, playbackStatus: "playing", lastOutputUrl: outputUrl }));
          const audio = new Audio(outputUrl);
          audio.onended = () => {
            setState(s => ({ ...s, playbackStatus: "idle" }));
            URL.revokeObjectURL(outputUrl);
            outputUrlRef.current = null;
          };
          audio.onerror = () => setState(s => ({ ...s, playbackStatus: "idle" }));
          await audio.play();
          return;
        } catch (ovErr) {
          if (!isOpenVoiceNotConfigured(ovErr)) {
            console.warn("OpenVoice fallito, ripiego su ElevenLabs:", ovErr);
          }
        }
      }

      if (!ELEVENLABS_TTS_ENABLED) throw new Error('ElevenLabs sospeso: uso la voce locale');

      // Step 1: Get Italian audio from ElevenLabs via secure edge function.
      // eleven_multilingual_v2 automatically speaks Italian when input is Italian text.
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const { data: { session } } = await supabase.auth.getSession();

      const ttsResponse = await fetch(`${supabaseUrl}/functions/v1/twin-tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": supabaseKey,
          "Authorization": `Bearer ${session?.access_token ?? supabaseKey}`,
        },
        body: JSON.stringify({ text: text.substring(0, 500) }),
      });

      if (!ttsResponse.ok) {
        throw new Error(`Edge function TTS failed: ${ttsResponse.status}`);
      }

      setState(s => ({ ...s, playbackStatus: "transforming" }));

      // Step 2: Decode MP3 → AudioBuffer
      const mp3Buffer = await ttsResponse.arrayBuffer();
      const decodeCtx = new AudioContext({ sampleRate: 44100 });
      let ttsBuffer: AudioBuffer;
      try {
        ttsBuffer = await decodeCtx.decodeAudioData(mp3Buffer);
      } finally {
        decodeCtx.close();
      }

      // Step 3: Apply the user's voice clone profile (pitch, formant, EQ transform)
      const transformed = await applyVoiceProfileToBuffer(ttsBuffer, profile);

      // Step 4: Encode transformed buffer → WAV blob → play
      const wav = audioBufferToWav(transformed);
      const outputUrl = URL.createObjectURL(wav);
      outputUrlRef.current = outputUrl;

      setState(s => ({ ...s, playbackStatus: "playing", lastOutputUrl: outputUrl }));

      const audio = new Audio(outputUrl);
      audio.onended = () => {
        setState(s => ({ ...s, playbackStatus: "idle" }));
        URL.revokeObjectURL(outputUrl);
        outputUrlRef.current = null;
      };
      audio.onerror = () => setState(s => ({ ...s, playbackStatus: "idle" }));
      await audio.play();

    } catch (err) {
      console.error("speakWithClone error:", err);
      setState(s => ({
        ...s,
        playbackStatus: "error",
        error: `Sintesi fallita: ${(err as Error).message}`,
      }));
      throw err; // propagate so ChatWithSelf can fallback to Kokoro
    }
  }, []);

  // ─── Expose ──────────────────────────────────────────────────────────────────

  const activeProfile = state.profiles.find(p => p.id === state.activeProfileId) ?? null;

  return {
    state,
    activeProfile,
    startRecording,
    stopRecording,
    createProfile,
    selectProfile,
    removeProfile,
    speakWithClone,
    isRecordingReady:  state.recordingStatus === "ready",
    canRecord: state.recordingStatus === "idle" || state.recordingStatus === "error",
    minDurationMet:  state.recordingSeconds >= MIN_RECORDING_SEC,
    MIN_RECORDING_SEC,
    MAX_RECORDING_SEC,
  };
}
