// Voce del gemello generata interamente sul dispositivo (nessun server, nessun costo).
// 1. Piper (voce neurale italiana, ~20 MB, salvata nel dispositivo dopo il primo uso)
// 2. Il profilo vocale dell'utente (creato dalla lettura dei testi) adatta tono e timbro.
import { listProfiles } from '@/utils/voiceProfileStore';
import { pullVoiceProfiles } from '@/lib/voiceProfileSync';
import { applyVoiceProfileToBuffer, audioBufferToWav } from '@/utils/voiceTransformer';
import { synthesizePersonalVoice } from '@/lib/personalPiperVoice';

export const ON_DEVICE_VOICE_ID = 'it_IT-riccardo-x_low' as const;

async function latestProfile() {
  try {
    await pullVoiceProfiles();
  } catch {
    /* offline: usa i profili già salvati */
  }
  const profiles = await listProfiles();
  if (!profiles.length) return null;
  return [...profiles].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))[0];
}

/** Genera un WAV con la voce on-device; `cloned` indica se è stato applicato il profilo dell'utente. */
export async function synthesizeOnDevice(text: string): Promise<{ blob: Blob; cloned: boolean }> {
  const clean = text.trim();
  if (!clean) throw new Error('Nessun testo da leggere');
  try {
    const personal = await synthesizePersonalVoice(clean);
    if (personal) return { blob: personal, cloned: true };
  } catch (error) {
    console.warn('Voce Piper personale non disponibile:', error);
  }
  const { predict } = await import('@diffusionstudio/vits-web');
  const raw = await predict({ text: clean, voiceId: ON_DEVICE_VOICE_ID });

  const profile = await latestProfile();
  if (!profile) return { blob: raw, cloned: false };

  const ctx = new AudioContext();
  try {
    const buffer = await ctx.decodeAudioData(await raw.arrayBuffer());
    const transformed = await applyVoiceProfileToBuffer(buffer, profile);
    return { blob: audioBufferToWav(transformed), cloned: true };
  } catch (e) {
    console.warn('Profilo vocale non applicato:', e);
    return { blob: raw, cloned: false };
  } finally {
    void ctx.close();
  }
}
