import { splitGpuSpeech } from './voice-provider-policy.ts';

// Configuration choice for the owner's trial, never a failure fallback.
export const TELFY_MODAL_ADMIN_TRIAL = false;
export const TELFY_MODAL_OWNER_ACCOUNT = 'b67a76aa-e3fc-4f8d-b116-b83a407f6d94';
export function useTelfyModal(context: unknown, admin: boolean, userId?: string): boolean {
  return TELFY_MODAL_ADMIN_TRIAL && context === 'telfy' && (admin || userId === TELFY_MODAL_OWNER_ACCOUNT);
}

/** Use the authenticated connector: it owns private reference URLs and usage logs. */
export async function telfyModalAudio(text: string, url: string, token: string, apiKey: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 145_000);
  const audioSegments: string[] = [];
  let isClonedVoice = true;
  try {
    for (const chunk of splitGpuSpeech(text)) {
      const response = await fetch(`${url}/functions/v1/openvoice-tts`, {
        method: 'POST', signal: controller.signal,
        headers: { Authorization: token, apikey: apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chunk, requireReference: true }),
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error('modal_speech_unavailable');
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length) throw new Error('modal_empty_audio');
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      audioSegments.push(btoa(binary));
      isClonedVoice = isClonedVoice && response.headers.get('X-Voice-Cloned') === 'true';
    }
    return { success: true, audioContent: audioSegments[0], audioSegments, contentType: 'audio/wav', isClonedVoice, provider: 'modal' };
  } finally {
    clearTimeout(timer);
  }
}