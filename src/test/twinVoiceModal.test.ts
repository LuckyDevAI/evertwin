import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ELEVENLABS_TTS_ENABLED, splitGpuSpeech } from '../../supabase/functions/_shared/voice-provider-policy';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), listProfiles: vi.fn(), pull: vi.fn(), play: vi.fn(),
  createUrl: vi.fn(), revokeUrl: vi.fn(), fetch: vi.fn(), deviceSpeak: vi.fn(), personal: vi.fn(),
  openRouterEnabled: vi.fn(), openRouterSpeech: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
vi.mock('@/utils/voiceProfileStore', () => ({ listProfiles: mocks.listProfiles }));
vi.mock('@/lib/voiceProfileSync', () => ({ pullVoiceProfiles: mocks.pull }));
vi.mock('@/utils/voiceTransformer', () => ({ applyVoiceProfileToBuffer: vi.fn(), audioBufferToWav: () => new Blob(['combined'], { type: 'audio/wav' }) }));
// These tests cover the cloud chain that runs when on-device speech is unavailable.
vi.mock('@/lib/personalPiperVoice', () => ({ synthesizePersonalVoice: mocks.personal }));
vi.mock('@/lib/openRouterVoice', () => ({ openRouterVoiceEnabled: mocks.openRouterEnabled, generateOpenRouterVoice: mocks.openRouterSpeech }));
vi.mock('@/lib/onDeviceVoice', () => ({ synthesizeOnDevice: () => Promise.reject(new Error('on-device off')) }));
import { speakWithTwinVoice, PIPER_STANDBY } from '@/lib/twinVoice';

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
  mocks.openRouterEnabled.mockResolvedValue(false);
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

describe('Voce del gemello — ElevenLabs prima, Modal e Piper in standby', () => {
  it('Piper è in standby', () => { expect(PIPER_STANDBY).toBe(true); });
  it('riproduce WAV Modal e mostra il fornitore corretto', async () => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ audioContent: 'AAAA', contentType: 'audio/wav', isClonedVoice: true, provider: 'modal' })));
    expect((await speakWithTwinVoice('Ciao.', { context: 'telfy' })).provider).toBe('modal');
    expect(mocks.play).toHaveBeenCalledTimes(1);
  });
  it('combina tutti i segmenti Modal prima di riprodurli', async () => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ audioContent: 'AAAA', audioSegments: ['AAAA','AAAA'], contentType: 'audio/wav', isClonedVoice: true, provider: 'modal' })));
    const result = await speakWithTwinVoice('Ciao.', { context: 'telfy' });
    expect(result.provider).toBe('modal');
    expect(result.objectUrl).toBe('blob:test-audio');
    expect(mocks.play).toHaveBeenCalledTimes(1);
  });
  it('usa subito ElevenLabs senza chiamare Modal', async () => {
    mocks.fetch.mockReset();
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ audioContent: 'AAAA', isClonedVoice: true })));
    const r = await speakWithTwinVoice('Ciao gemello.', { context: 'telfy' });
    expect(r.provider).toBe('elevenlabs');
    expect(mocks.fetch.mock.calls[0][0]).toContain('speak-reminder');
    expect(mocks.fetch.mock.calls.some(c => String(c[0]).includes('openvoice-tts'))).toBe(false);
    expect(mocks.personal).not.toHaveBeenCalled();
  });
  it('se tutto fallisce usa la voce di sistema, non Piper', async () => {
    mocks.fetch.mockResolvedValue(new Response('{}', { status: 500 }));
    const r = await speakWithTwinVoice('Ciao gemello.');
    expect(r.provider).toBe('device');
    expect(mocks.deviceSpeak).toHaveBeenCalled();
  });
  it('OpenRouter richiede la scelta dell’account e esclude Telfy e Parla con te stesso', async () => {
    mocks.openRouterEnabled.mockResolvedValue(true);
    mocks.openRouterSpeech.mockResolvedValue(new Blob(['wav']));
    expect((await speakWithTwinVoice('Avviso')).provider).toBe('openrouter');
    expect(mocks.openRouterSpeech).toHaveBeenCalledWith('Avviso', 'general');
    mocks.fetch.mockImplementation(async () => new Response(JSON.stringify({ audioContent: 'AAAA', isClonedVoice: true })));
    expect((await speakWithTwinVoice('Avviso', { context: 'telfy' })).provider).toBe('elevenlabs');
    expect((await speakWithTwinVoice('Ciao', { context: 'self' })).provider).toBe('elevenlabs');
    expect(mocks.openRouterSpeech).toHaveBeenCalledTimes(1);
  });
  it('un rifiuto OpenRouter non avvia richieste ElevenLabs o una ripetizione a pagamento', async () => {
    mocks.openRouterEnabled.mockResolvedValue(true);
    mocks.openRouterSpeech.mockRejectedValue(new Error('Accesso negato'));
    expect((await speakWithTwinVoice('Avviso')).provider).toBe('device');
    expect(mocks.openRouterSpeech).toHaveBeenCalledTimes(1);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
