// Riproduzione vocale del Gemello con la voce dell'utente, di default per tutti gli account.
//
// Ordine di preferenza:
//  1. F5-TTS su Modal con campione dell'account, se disponibile
//  2. ElevenLabs soltanto se la politica del fornitore è abilitata
//  3. Voce del dispositivo (la chat gestisce il proprio ripiego Kokoro)
//
// Espone un'unica funzione usata da saluto di benvenuto, promemoria e altre notifiche vocali.

import { supabase } from '@/integrations/supabase/client';
import { listProfiles } from '@/utils/voiceProfileStore';
import { applyVoiceProfileToBuffer, audioBufferToWav } from '@/utils/voiceTransformer';
import { pullVoiceProfiles } from '@/lib/voiceProfileSync';
import { isOpenVoiceEnabled, synthesizeWithOpenVoice } from '@/lib/openVoice';
import { synthesizeOnDevice } from '@/lib/onDeviceVoice';
import { synthesizePersonalVoice } from '@/lib/personalPiperVoice';
import { generateOpenRouterVoice, openRouterVoiceEnabled } from '@/lib/openRouterVoice';
import voiceConfig from '@/config/voice-config.json';
import { ELEVENLABS_TTS_ENABLED, splitGpuSpeech } from '../../supabase/functions/_shared/voice-provider-policy';
import { hasCloudVoiceAccess, applyFreeTwinVoice } from '@/lib/freeTwinVoice';

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Applica il profilo vocale locale più recente all'audio MP3, se disponibile. */
async function applyLocalClone(mp3: ArrayBuffer): Promise<string | null> {
  try {
    // On a new installation IndexedDB starts empty: restore the account's
    // profile before choosing the local fallback voice.
    await pullVoiceProfiles();
    const profiles = await listProfiles();
    if (!profiles.length) return null;
    const profile = [...profiles].sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
    )[0];

    const ctx = new AudioContext({ sampleRate: 44100 });
    let buffer: AudioBuffer;
    try {
      buffer = await ctx.decodeAudioData(mp3.slice(0));
    } finally {
      ctx.close();
    }

    const transformed = await applyVoiceProfileToBuffer(buffer, profile);
    return URL.createObjectURL(audioBufferToWav(transformed));
  } catch (e) {
    console.error('Trasformazione voce locale fallita:', e);
    return null;
  }
}

export interface TwinSpeakResult {
  audio: HTMLAudioElement | null;
  objectUrl: string | null;
  usedClonedVoice: boolean;
  /** true quando l'audio è prodotto dalla sintesi vocale del dispositivo. */
  usedDeviceVoice: boolean;
  provider?: 'ondevice' | 'modal' | 'elevenlabs' | 'device' | 'openrouter';
}

export interface TwinSpeakOptions {
  /** 'telfy' and 'self' keep ElevenLabs; other callers may use the OpenRouter trial. */
  context?: 'telfy' | 'self';
  onEnded?: () => void;
  onError?: () => void;
  /**
   * Se false, non si usa la voce del dispositivo come ultima risorsa:
   * il chiamante ha già una propria catena di ripiego (es. la chat).
   */
  allowDeviceVoice?: boolean;
}

/** Interrompe un'eventuale lettura in corso con la voce del dispositivo. */
let deviceSpeechGeneration = 0;
export function stopDeviceVoice() {
  deviceSpeechGeneration++;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* noop */
  }
}

/**
 * Ultima rete di sicurezza: se la voce cloud non produce audio, il gemello
 * parla comunque con la sintesi vocale del dispositivo. Non deve mai restare muto.
 */
async function speakWithDeviceVoice(
  text: string,
  options?: TwinSpeakOptions,
): Promise<TwinSpeakResult> {
  const silent: TwinSpeakResult = {
    audio: null, objectUrl: null, usedClonedVoice: false, usedDeviceVoice: false,
  };
  // Il chiamante gestisce già il proprio ripiego: non sovrapporre due voci.
  if (options?.allowDeviceVoice === false) {
    options?.onError?.();
    return silent;
  }
  try {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    const generation = ++deviceSpeechGeneration;
    if (!synth || !text.trim()) {
      options?.onError?.();
      return silent;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = document.documentElement.lang || 'it-IT';
    await applyFreeTwinVoice(utterance);
    if (generation !== deviceSpeechGeneration) return silent;
    utterance.onend = () => options?.onEnded?.();
    utterance.onerror = () => options?.onError?.();
    synth.speak(utterance);
  } catch (e) {
    console.error('Sintesi vocale del dispositivo fallita:', e);
    options?.onError?.();
    return silent;
  }
  return { audio: null, objectUrl: null, usedClonedVoice: false, usedDeviceVoice: true, provider: 'device' };
}

/** One playable WAV for the entire chunk, including texts longer than 800 chars. */
async function modalSpeech(text: string): Promise<{ blob: Blob; cloned: boolean }> {
  const chunks = splitGpuSpeech(text, voiceConfig.features.openSourceConnector.maxTextLength);
  const blobs: Blob[] = [];
  let cloned = true;
  for (const chunk of chunks) {
    const metadata: { usedClonedVoice?: boolean } = {};
    blobs.push(await synthesizeWithOpenVoice(chunk, 800, metadata));
    cloned = cloned && metadata.usedClonedVoice === true;
  }
  const single = blobs[0];
  if (!single) throw new Error('Nessun testo da leggere');
  if (blobs.length === 1) return { blob: single, cloned };
  const ctx = new AudioContext({ sampleRate: 24000 });
  try {
    const buffers: AudioBuffer[] = [];
    for (const blob of blobs) buffers.push(await ctx.decodeAudioData(await blob.arrayBuffer()));
    const combined = ctx.createBuffer(1, buffers.reduce((n, b) => n + b.length, 0), ctx.sampleRate);
    let offset = 0;
    for (const buffer of buffers) {
      combined.copyToChannel(buffer.getChannelData(0), 0, offset);
      offset += buffer.length;
    }
    return { blob: audioBufferToWav(combined), cloned };
  } finally {
    void ctx.close();
  }
}

/**
 * Genera l'audio del testo con la voce del gemello e lo riproduce.
 * Restituisce l'elemento audio così che il chiamante possa gestire stop/eventi.
 */
async function speakOnDevice(text: string, handlers?: TwinSpeakOptions): Promise<TwinSpeakResult> {
  let objectUrl: string | null = null;
  try {
    const { blob, cloned } = await synthesizeOnDevice(text);
    objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    const url = objectUrl;
    audio.onended = () => { URL.revokeObjectURL(url); handlers?.onEnded?.(); };
    audio.onerror = () => { URL.revokeObjectURL(url); handlers?.onError?.(); };
    await audio.play();
    return { audio, objectUrl, usedClonedVoice: cloned, usedDeviceVoice: false, provider: 'ondevice' };
  } catch (error) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    console.warn('Voce on-device non disponibile:', error);
    return speakWithDeviceVoice(text, handlers);
  }
}

/** Piper (personale e base) in standby: resta nel codice, non viene usato. */
export const PIPER_STANDBY = true;

function speakFallback(text: string, handlers?: TwinSpeakOptions): Promise<TwinSpeakResult> {
  return PIPER_STANDBY ? speakWithDeviceVoice(text, handlers) : speakOnDevice(text, handlers);
}

async function speakWithModal(text: string, handlers?: TwinSpeakOptions): Promise<TwinSpeakResult | null> {
  let objectUrl: string | null = null;
  try {
    const { blob, cloned } = await modalSpeech(text);
    objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    const cleanup = () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
    audio.onended = () => { cleanup(); handlers?.onEnded?.(); };
    audio.onerror = () => { cleanup(); handlers?.onError?.(); };
    await audio.play();
    return { audio, objectUrl, usedClonedVoice: cloned, usedDeviceVoice: false, provider: 'modal' };
  } catch (error) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    console.warn('Modal non disponibile:', error);
    return null;
  }
}

export async function speakWithTwinVoice(
  text: string,
  handlers?: TwinSpeakOptions,
): Promise<TwinSpeakResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return speakFallback(text, handlers);
  if (!(await hasCloudVoiceAccess())) return speakWithDeviceVoice(text, handlers);

  // Account opt-in OpenRouter trial for every caller except Telfy and chat with self.
  if (!handlers?.context && await openRouterVoiceEnabled(session.user.id)) {
    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(await generateOpenRouterVoice(text, 'general'));
      const audio = new Audio(objectUrl);
      const url = objectUrl;
      audio.onended = () => { URL.revokeObjectURL(url); handlers?.onEnded?.(); };
      audio.onerror = () => { URL.revokeObjectURL(url); handlers?.onError?.(); };
      await audio.play();
      return { audio, objectUrl, usedClonedVoice: false, usedDeviceVoice: false, provider: 'openrouter' };
    } catch {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      // Do not retry, switch billed providers or lose the reminder on a denial.
      return speakWithDeviceVoice(text, handlers);
    }
  }

  // Prima scelta: Modal F5-TTS con il campione vocale dell'account.
  if (isOpenVoiceEnabled(voiceConfig)) {
    const modal = await speakWithModal(text, handlers);
    if (modal) return modal;
  }

  // Piper personale solo se non in standby.
  if (!PIPER_STANDBY) {
    const personal = await speakWithPersonalPiper(text, handlers);
    if (personal) return personal;
  }

  if (ELEVENLABS_TTS_ENABLED) {
    const result = await speakWithElevenLabs(text, session, handlers);
    if (result) return result;
  }

  return speakFallback(text, handlers);
}

async function speakWithElevenLabs(
  text: string,
  session: { access_token: string; user: { id: string } },
  handlers?: TwinSpeakOptions,
): Promise<TwinSpeakResult | null> {
  let data: { audioContent?: string; audioSegments?: string[]; contentType?: string; isClonedVoice?: boolean; provider?: 'modal' | 'google' | 'fish' | 'elevenlabs' } | null = null;
  try {
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak-reminder`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ text, userId: session.user.id, context: handlers?.context === 'telfy' ? 'telfy' : undefined }),
      },
    );
    if (!response.ok) throw new Error(`Errore generazione audio: ${response.status}`);
    data = await response.json();
  } catch (e) {
    console.error('ElevenLabs non disponibile:', e);
    return null;
  }
  if (!data?.audioContent) return null;

  const mp3 = base64ToArrayBuffer(data.audioContent);
  let src = `data:${data.contentType || 'audio/mpeg'};base64,${data.audioContent}`;
  let objectUrl: string | null = null;
  let usedClonedVoice = Boolean(data.isClonedVoice);
  if (data.audioSegments && data.audioSegments.length > 1) {
    const ctx = new AudioContext({ sampleRate: 24000 });
    try {
      const buffers: AudioBuffer[] = [];
      for (const segment of data.audioSegments) buffers.push(await ctx.decodeAudioData(base64ToArrayBuffer(segment)));
      const combined = ctx.createBuffer(1, buffers.reduce((n, b) => n + b.length, 0), ctx.sampleRate);
      let offset = 0;
      for (const buffer of buffers) { combined.copyToChannel(buffer.getChannelData(0), 0, offset); offset += buffer.length; }
      objectUrl = URL.createObjectURL(audioBufferToWav(combined));
      src = objectUrl;
    } catch { return null; } finally { void ctx.close(); }
  }
  if (!usedClonedVoice) {
    const localUrl = await applyLocalClone(mp3);
    if (localUrl) { objectUrl = localUrl; src = localUrl; usedClonedVoice = true; }
  }
  const audio = new Audio(src);
  const cleanup = () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  audio.onended = () => { cleanup(); handlers?.onEnded?.(); };
  audio.onerror = () => { cleanup(); handlers?.onError?.(); };
  try {
    await audio.play();
  } catch (e) {
    console.error('Riproduzione audio fallita:', e);
    cleanup();
    return null;
  }
  return { audio, objectUrl, usedClonedVoice, usedDeviceVoice: false, provider: data.provider === 'modal' ? 'modal' : 'elevenlabs' };
}

async function speakWithPersonalPiper(text: string, handlers?: TwinSpeakOptions): Promise<TwinSpeakResult | null> {
  let objectUrl: string | null = null;
  try {
    const blob = await synthesizePersonalVoice(text.trim());
    if (!blob) return null;
    objectUrl = URL.createObjectURL(blob);
    const url = objectUrl;
    const audio = new Audio(url);
    audio.onended = () => { URL.revokeObjectURL(url); handlers?.onEnded?.(); };
    audio.onerror = () => { URL.revokeObjectURL(url); handlers?.onError?.(); };
    await audio.play();
    return { audio, objectUrl, usedClonedVoice: true, usedDeviceVoice: false, provider: 'ondevice' };
  } catch (error) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    console.warn('Voce Piper personale non disponibile:', error);
    return null;
  }
}
