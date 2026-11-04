import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ELEVENLABS_TTS_ENABLED, splitGpuSpeech } from '../../supabase/functions/_shared/voice-provider-policy';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), listProfiles: vi.fn(), pull: vi.fn(), play: vi.fn(),
  createUrl: vi.fn(), revokeUrl: vi.fn(), fetch: vi.fn(), deviceSpeak: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
vi.mock('@/utils/voiceProfileStore', () => ({ listProfiles: mocks.listProfiles }));
vi.mock('@/lib/voiceProfileSync', () => ({ pullVoiceProfiles: mocks.pull }));
vi.mock('@/utils/voiceTransformer', () => ({ applyVoiceProfileToBuffer: vi.fn(), audioBufferToWav: () => new Blob(['combined'], { type: 'audio/wav' }) }));
// These tests cover the cloud chain that runs when on-device speech is unavailable.
vi.mock('@/lib/onDeviceVoice', () => ({ synthesizeOnDevice: () => Promise.reject(new Error('on-device off')) }));
import { speakWithTwinVoice } from '@/lib/twinVoice';
import { OpenVoiceTimeoutError, OpenVoiceNotConfiguredError, synthesizeWithOpenVoice } from '@/lib/openVoice';

const audios: { onended?: () => void; onerror?: () => void; play: typeof mocks.play }[] = [];
class FakeAudio {
  onended?: () => void;
  onerror?: () => void;
  play = mocks.play;
  constructor() { audios.push(this); }
}
class FakeContext {
  sampleRate = 24000;
  decodeAudioData = async () => ({ length: 2, getChannelData: () => new Float32Array([0.2, 0.1]) });
  createBuffer = () => ({ copyToChannel: vi.fn() });
  close = vi.fn().mockResolvedValue(undefined);
}
beforeEach(() => {
  vi.clearAllMocks(); audios.length = 0;
  mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'test-session', user: { id: 'test-user' } } } });
  mocks.fetch.mockImplementation(async () => new Response(new Blob(['wav'], { type: 'audio/wav' }), { headers: { 'X-Voice-Cloned': 'true' } }));
  mocks.play.mockResolvedValue(undefined);
  mocks.createUrl.mockReturnValue('blob:test-audio');
  vi.stubGlobal('fetch', mocks.fetch);
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), speak: mocks.deviceSpeak });
  vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: mocks.createUrl, revokeObjectURL: mocks.revokeUrl }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Telfy e promemoria — Modal durante la pausa ElevenLabs', () => {
  it('esclude ElevenLabs durante la pausa richiesta', () => {
    expect(ELEVENLABS_TTS_ENABLED).toBe(false);
  });
  it('Telfy usa Modal e non chiama speak-reminder', async () => {
    const result = await speakWithTwinVoice('Ciao, sono il tuo gemello digitale.', { context: 'telfy' });
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.fetch.mock.calls[0][0]).toContain('/functions/v1/openvoice-tts');
    expect(mocks.fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer test-session');
    expect(result.provider).toBe('modal');
    expect(result.usedClonedVoice).toBe(true);
    expect(mocks.play).toHaveBeenCalledTimes(1);
    expect(mocks.listProfiles).not.toHaveBeenCalled();
  });
  it('anche il promemoria ordinario usa Modal senza ID voce ElevenLabs', async () => {
    mocks.fetch.mockResolvedValue(new Response(new Blob(['wav']), { headers: { 'X-Voice-Cloned': 'false' } }));
    const result = await speakWithTwinVoice('Promemoria: porta i documenti.');
    expect(result.provider).toBe('modal');
    expect(result.usedClonedVoice).toBe(false);
    expect(mocks.fetch.mock.calls[0][0]).toContain('openvoice-tts');
  });
  it.each([503, 500, 502, 504])('con Modal %s usa il dispositivo, mai ElevenLabs', async status => {
    mocks.fetch.mockResolvedValue(new Response('servizio non disponibile', { status }));
    const result = await speakWithTwinVoice('Promemoria: porta i documenti.', { context: 'telfy' });
    expect(result.usedDeviceVoice).toBe(true);
    expect(mocks.deviceSpeak).toHaveBeenCalledTimes(1);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.fetch.mock.calls[0][0]).toContain('openvoice-tts');
  });
  it('distingue il timeout dalla configurazione mancante, senza riprovare la sintesi a pagamento', async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ error: 'openvoice_timeout' }), { status: 504 }));
    await expect(synthesizeWithOpenVoice('Ciao gemello.')).rejects.toBeInstanceOf(OpenVoiceTimeoutError);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
  it('un servizio temporaneamente indisponibile non viene dichiarato non configurato', async () => {
    mocks.fetch.mockImplementation(async () => new Response(JSON.stringify({ error: 'openvoice_provider_failed' }), { status: 503 }));
    await expect(synthesizeWithOpenVoice('Ciao gemello.')).rejects.not.toBeInstanceOf(OpenVoiceNotConfiguredError);
  });
  it('riconosce la configurazione mancante dal codice restituito', async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ error: 'openvoice_not_configured' }), { status: 503 }));
    await expect(synthesizeWithOpenVoice('Ciao gemello.')).rejects.toBeInstanceOf(OpenVoiceNotConfiguredError);
  });
  it('la chat mantiene il proprio ripiego locale senza voce doppia', async () => {
    mocks.fetch.mockResolvedValue(new Response('no', { status: 503 }));
    const onError = vi.fn();
    const result = await speakWithTwinVoice('Ciao gemello.', { allowDeviceVoice: false, onError });
    expect(result.audio).toBeNull();
    expect(mocks.deviceSpeak).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it('rilascia l’audio e avanza una sola volta alla fine della lettura', async () => {
    const onEnded = vi.fn();
    await speakWithTwinVoice('Ciao gemello.', { onEnded });
    expect(onEnded).not.toHaveBeenCalled();
    audios[0]?.onended?.();
    expect(onEnded).toHaveBeenCalledTimes(1);
    expect(mocks.revokeUrl).toHaveBeenCalledWith('blob:test-audio');
  });
  it('legge tutto un blocco Telfy oltre 800 caratteri, con una sola riproduzione', async () => {
    const text = Array.from({ length: 190 }, (_, i) => `documento${i}`).join(' ');
    const result = await speakWithTwinVoice(text, { context: 'telfy' });
    const payloads = mocks.fetch.mock.calls.map(call => JSON.parse(call[1].body).text as string);
    expect(payloads.length).toBeGreaterThan(1);
    expect(payloads.every(chunk => chunk.length <= 800)).toBe(true);
    expect(payloads.join(' ')).toBe(text);
    expect(result.provider).toBe('modal');
    expect(mocks.play).toHaveBeenCalledTimes(1);
  });
  it('senza sessione non invia testi né credenziali a nessun servizio', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    const result = await speakWithTwinVoice('Ciao gemello.');
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(result.usedDeviceVoice).toBe(true);
  });
  it('non perde neppure parole più lunghe del limite GPU', () => {
    const text = 'a'.repeat(1700);
    const chunks = splitGpuSpeech(text);
    expect(chunks.map(c => c.length)).toEqual([800, 800, 100]);
    expect(chunks.join('')).toBe(text);
  });
});