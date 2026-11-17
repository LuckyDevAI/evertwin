import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ELEVENLABS_TTS_ENABLED, splitGpuSpeech } from '../../supabase/functions/_shared/voice-provider-policy';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), listProfiles: vi.fn(), pull: vi.fn(), play: vi.fn(),
  createUrl: vi.fn(), revokeUrl: vi.fn(), fetch: vi.fn(), deviceSpeak: vi.fn(), personal: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
vi.mock('@/utils/voiceProfileStore', () => ({ listProfiles: mocks.listProfiles }));
vi.mock('@/lib/voiceProfileSync', () => ({ pullVoiceProfiles: mocks.pull }));
vi.mock('@/utils/voiceTransformer', () => ({ applyVoiceProfileToBuffer: vi.fn(), audioBufferToWav: () => new Blob(['combined'], { type: 'audio/wav' }) }));
// These tests cover the cloud chain that runs when on-device speech is unavailable.
vi.mock('@/lib/personalPiperVoice', () => ({ synthesizePersonalVoice: mocks.personal }));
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

describe('Voce del gemello — Modal prima, Piper in standby', () => {
  it('Piper è in standby', () => { expect(PIPER_STANDBY).toBe(true); });
  it('usa Modal come prima scelta e non Piper', async () => {
    const r = await speakWithTwinVoice('Ciao gemello.', { context: 'telfy' });
    expect(r.provider).toBe('modal');
    expect(mocks.fetch.mock.calls[0][0]).toContain('openvoice-tts');
    expect(mocks.personal).not.toHaveBeenCalled();
  });
  it('se Modal fallisce passa a ElevenLabs, senza Piper', async () => {
    mocks.fetch.mockReset();
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'x' }), { status: 500 }));
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ audioContent: 'AAAA', isClonedVoice: true })));
    const r = await speakWithTwinVoice('Ciao gemello.');
    expect(r.provider).toBe('elevenlabs');
    expect(mocks.personal).not.toHaveBeenCalled();
  });
  it('se tutto fallisce usa la voce di sistema, non Piper', async () => {
    mocks.fetch.mockResolvedValue(new Response('{}', { status: 500 }));
    const r = await speakWithTwinVoice('Ciao gemello.');
    expect(r.provider).toBe('device');
    expect(mocks.deviceSpeak).toHaveBeenCalled();
  });
});
