import { useState, useCallback, useRef } from "react";
import { analyzeVoice, computeTransform, type VoiceProfile, type VoiceTransform } from "@/utils/voiceAnalyzer";
import { transformAudio, audioBufferToWav, playAudioBuffer } from "@/utils/voiceTransformer";
import { synthesizeSpeech } from "@/lib/kokoro";

const STORAGE_KEY = "voiceclone_profiles";
const MIN_RECORDING_SEC = 5;

export type RecordingStatus = "idle" | "recording" | "processing" | "ready" | "error";
export type PlaybackStatus = "idle" | "generating" | "transforming" | "playing";

export interface VoiceCloneState {
  recordingStatus: RecordingStatus;
  recordingSeconds: number;
  playbackStatus: PlaybackStatus;
  profiles: VoiceProfile[];
  activeProfileId: string | null;
  profileCount: number;
  error: string | null;
  waveformData: Float32Array | null;
  spectrumData: Uint8Array | null;
  lastOutputUrl: string | null;
}

function loadProfiles(): VoiceProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveProfiles(profiles: VoiceProfile[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
}

export function useVoiceClone() {
  const [state, setState] = useState<VoiceCloneState>(() => {
    const profiles = loadProfiles();
    return {
      recordingStatus: "idle",
      recordingSeconds: 0,
      playbackStatus: "idle",
      profiles,
      activeProfileId: profiles[0]?.id ?? null,
      profileCount: profiles.length,
      error: null,
      waveformData: null,
      spectrumData: null,
      lastOutputUrl: null,
    };
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const update = useCallback((patch: Partial<VoiceCloneState>) => {
    setState(prev => ({ ...prev, ...patch }));
  }, []);

  // ── Live visualization during recording ─────────────────────────────────
  const startVisualization = useCallback((stream: MediaStream) => {
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    analyserRef.current = analyser;

    const waveArray = new Float32Array(analyser.fftSize);
    const freqArray = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getFloatTimeDomainData(waveArray);
      analyser.getByteFrequencyData(freqArray);
      update({ waveformData: new Float32Array(waveArray), spectrumData: new Uint8Array(freqArray) });
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, [update]);

  const stopVisualization = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
  }, []);

  // ── Recording ───────────────────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stopVisualization();
        update({ recordingStatus: "processing", waveformData: null, spectrumData: null });

        try {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const arrayBuf = await blob.arrayBuffer();
          const actx = new AudioContext();
          const audioBuf = await actx.decodeAudioData(arrayBuf);
          await actx.close();
          audioBufferRef.current = audioBuf;

          // Generate static waveform/spectrum from buffer
          const channelData = audioBuf.getChannelData(0);
          const downsampled = new Float32Array(1024);
          const step = Math.floor(channelData.length / 1024);
          for (let i = 0; i < 1024; i++) downsampled[i] = channelData[i * step] ?? 0;

          update({ recordingStatus: "ready", waveformData: downsampled });
        } catch (err: any) {
          update({ recordingStatus: "error", error: err.message });
        }
      };

      update({ recordingStatus: "recording", recordingSeconds: 0, error: null });
      recorder.start(250);

      let sec = 0;
      timerRef.current = setInterval(() => {
        sec++;
        update({ recordingSeconds: sec });
        if (sec >= 120) stopRecording();
      }, 1000);

      startVisualization(stream);
    } catch (err: any) {
      update({ recordingStatus: "error", error: `Microfono non disponibile: ${err.message}` });
    }
  }, [update, startVisualization, stopVisualization]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  // ── Profile management ──────────────────────────────────────────────────
  const createProfile = useCallback(async (name: string) => {
    const buf = audioBufferRef.current;
    if (!buf) return;

    update({ recordingStatus: "processing" });

    try {
      const analysis = await analyzeVoice(buf);
      const transform = computeTransform(analysis.pitchMean);

      const profile: VoiceProfile = {
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        ...analysis,
        transform,
      };

      const newProfiles = [...state.profiles, profile];
      saveProfiles(newProfiles);

      setState(prev => ({
        ...prev,
        profiles: newProfiles,
        profileCount: newProfiles.length,
        activeProfileId: prev.activeProfileId ?? profile.id,
        recordingStatus: "idle",
        waveformData: null,
        spectrumData: null,
      }));

      audioBufferRef.current = null;
    } catch (err: any) {
      update({ recordingStatus: "error", error: err.message });
    }
  }, [state.profiles, update]);

  const selectProfile = useCallback((id: string) => {
    update({ activeProfileId: id });
  }, [update]);

  const removeProfile = useCallback((id: string) => {
    const newProfiles = state.profiles.filter(p => p.id !== id);
    saveProfiles(newProfiles);
    setState(prev => ({
      ...prev,
      profiles: newProfiles,
      profileCount: newProfiles.length,
      activeProfileId: prev.activeProfileId === id ? (newProfiles[0]?.id ?? null) : prev.activeProfileId,
    }));
  }, [state.profiles]);

  // ── Synthesis with clone ────────────────────────────────────────────────
  const speakWithClone = useCallback(async (text: string) => {
    const profile = state.profiles.find(p => p.id === state.activeProfileId);
    if (!profile || !text.trim()) return;

    try {
      update({ playbackStatus: "generating", error: null });

      // Generate speech with Kokoro TTS
      const rawAudio = await synthesizeSpeech(text);

      // Create AudioBuffer from Kokoro output
      const sampleRate = 24000; // Kokoro outputs at 24kHz
      const ctx = new AudioContext({ sampleRate });
      const audioBuf = ctx.createBuffer(1, rawAudio.length, sampleRate);
      audioBuf.copyToChannel(Float32Array.from(rawAudio), 0);
      await ctx.close();

      // Apply voice transform
      update({ playbackStatus: "transforming" });
      const transformedBuf = await transformAudio(audioBuf, profile.transform);

      // Create downloadable URL
      const wavBlob = audioBufferToWav(transformedBuf);
      const url = URL.createObjectURL(wavBlob);
      update({ lastOutputUrl: url });

      // Play
      update({ playbackStatus: "playing" });
      await playAudioBuffer(transformedBuf);

      update({ playbackStatus: "idle" });
    } catch (err: any) {
      update({ playbackStatus: "idle", error: err.message });
    }
  }, [state.profiles, state.activeProfileId, update]);

  // ── Derived ─────────────────────────────────────────────────────────────
  const activeProfile = state.profiles.find(p => p.id === state.activeProfileId) ?? null;
  const isRecordingReady = state.recordingStatus === "ready";
  const canRecord = state.recordingStatus === "idle" || state.recordingStatus === "ready" || state.recordingStatus === "error";
  const minDurationMet = state.recordingSeconds >= MIN_RECORDING_SEC;

  return {
    state,
    activeProfile,
    startRecording,
    stopRecording,
    createProfile,
    selectProfile,
    removeProfile,
    speakWithClone,
    isRecordingReady,
    canRecord,
    minDurationMet,
    MIN_RECORDING_SEC,
  };
}
