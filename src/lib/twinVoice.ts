// Riproduzione vocale del Gemello con la voce dell'utente, di default per tutti gli account.
//
// Ordine di preferenza:
//  1. Voce clonata su ElevenLabs (se l'utente l'ha creata) — gestita lato edge function
//  2. Voce base + trasformazione locale del profilo vocale registrato (IndexedDB)
//  3. Voce base
//
// Espone un'unica funzione usata da saluto di benvenuto, promemoria e altre notifiche vocali.

import { supabase } from '@/integrations/supabase/client';
import { listProfiles } from '@/utils/voiceProfileStore';
import { applyVoiceProfileToBuffer, audioBufferToWav } from '@/utils/voiceTransformer';
import { pullVoiceProfiles } from '@/lib/voiceProfileSync';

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
}

export interface TwinSpeakOptions {
  context?: 'telfy';
  onEnded?: () => void;
  onError?: () => void;
  /**
   * Se false, non si usa la voce del dispositivo come ultima risorsa:
   * il chiamante ha già una propria catena di ripiego (es. la chat).
   */
  allowDeviceVoice?: boolean;
}

/** Interrompe un'eventuale lettura in corso con la voce del dispositivo. */
export function stopDeviceVoice() {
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
function speakWithDeviceVoice(
  text: string,
  options?: TwinSpeakOptions,
): TwinSpeakResult {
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
    if (!synth || !text.trim()) {
      options?.onError?.();
      return silent;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = document.documentElement.lang || 'it-IT';
    utterance.onend = () => options?.onEnded?.();
    utterance.onerror = () => options?.onError?.();
    synth.speak(utterance);
  } catch (e) {
    console.error('Sintesi vocale del dispositivo fallita:', e);
    options?.onError?.();
    return silent;
  }
  return { audio: null, objectUrl: null, usedClonedVoice: false, usedDeviceVoice: true };
}

/**
 * Genera l'audio del testo con la voce del gemello e lo riproduce.
 * Restituisce l'elemento audio così che il chiamante possa gestire stop/eventi.
 */
export async function speakWithTwinVoice(
  text: string,
  handlers?: TwinSpeakOptions,
): Promise<TwinSpeakResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return speakWithDeviceVoice(text, handlers);
  }

  let data: { audioContent?: string; isClonedVoice?: boolean } | null = null;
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
        body: JSON.stringify({ text, userId: session.user.id, context: handlers?.context }),
      },
    );
    if (!response.ok) throw new Error(`Errore generazione audio: ${response.status}`);
    data = await response.json();
  } catch (e) {
    console.error('Voce cloud non disponibile, uso la voce del dispositivo:', e);
    return speakWithDeviceVoice(text, handlers);
  }

  if (!data?.audioContent) {
    return speakWithDeviceVoice(text, handlers);
  }

  const mp3 = base64ToArrayBuffer(data.audioContent);
  let src = `data:audio/mpeg;base64,${data.audioContent}`;
  let objectUrl: string | null = null;
  let usedClonedVoice = Boolean(data.isClonedVoice);

  if (!usedClonedVoice) {
    const localUrl = await applyLocalClone(mp3);
    if (localUrl) {
      objectUrl = localUrl;
      src = localUrl;
      usedClonedVoice = true;
    }
  }

  const audio = new Audio(src);
  const cleanup = () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  };
  audio.onended = () => { cleanup(); handlers?.onEnded?.(); };
  audio.onerror = () => { cleanup(); handlers?.onError?.(); };

  try {
    await audio.play();
  } catch (e) {
    console.error('Riproduzione audio fallita, uso la voce del dispositivo:', e);
    cleanup();
    return speakWithDeviceVoice(text, handlers);
  }
  return { audio, objectUrl, usedClonedVoice, usedDeviceVoice: false };
}
