import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isPersonalVoiceManifest, isPiperConfig } from '@/lib/piper/rules';

const mocks = vi.hoisted(() => ({ personal: vi.fn(), predict: vi.fn(), profiles: vi.fn() }));
vi.mock('@/lib/personalPiperVoice', () => ({ synthesizePersonalVoice: mocks.personal }));
vi.mock('@diffusionstudio/vits-web', () => ({ predict: mocks.predict }));
vi.mock('@/utils/voiceProfileStore', () => ({ listProfiles: mocks.profiles }));
vi.mock('@/lib/voiceProfileSync', () => ({ pullVoiceProfiles: vi.fn() }));
import { synthesizeOnDevice, ON_DEVICE_VOICE_ID } from '@/lib/onDeviceVoice';

const manifest = {
  version: 1, name: 'Luca', modelPath: 'luca/piper/abc/luca_voce.onnx',
  configPath: 'luca/piper/abc/luca_voce.onnx.json', sha256: 'a'.repeat(64), size: 63500000,
};

describe('Private trained Piper voice', () => {
  it('accepts only the owner’s private model paths', () => {
    expect(isPersonalVoiceManifest(manifest, 'luca')).toBe(true);
    expect(isPersonalVoiceManifest(manifest, 'another-account')).toBe(false);
  });
  it('rejects remote URLs and traversal in voice preferences', () => {
    for (const modelPath of ['https://example.com/luca_voce.onnx', 'luca/piper/../other.onnx', 'luca/piper/x.onnx?token=x']) {
      expect(isPersonalVoiceManifest({ ...manifest, modelPath }, 'luca')).toBe(false);
    }
  });
  it('requires an integrity digest and a complete positive model size', () => {
    expect(isPersonalVoiceManifest({ ...manifest, sha256: '' }, 'luca')).toBe(false);
    expect(isPersonalVoiceManifest({ ...manifest, size: 0 }, 'luca')).toBe(false);
  });
  it('accepts the trained Italian single-speaker 22050 Hz configuration', () => {
    const config = { audio: { sample_rate: 22050 }, espeak: { voice: 'it' },
      inference: { noise_scale: 0.667, length_scale: 1, noise_w: 0.8 },
      phoneme_id_map: { _: [0] }, speaker_id_map: {} };
    expect(isPiperConfig(config)).toBe(true);
    expect(isPiperConfig({ ...config, audio: { sample_rate: 0 } })).toBe(false);
    expect(isPiperConfig({ ...config, speaker_id_map: { other: 1 } })).toBe(false);
  });
});

describe('On-device clone selection', () => {
  beforeEach(() => {
    vi.clearAllMocks(); mocks.profiles.mockResolvedValue([]);
    mocks.predict.mockResolvedValue(new Blob(['generic'], { type: 'audio/wav' }));
  });
  it('uses the actual neural clone without applying a pitch/EQ profile', async () => {
    const blob = new Blob(['trained-clone'], { type: 'audio/wav' });
    mocks.personal.mockResolvedValue(blob);
    const result = await synthesizeOnDevice('Ciao Luca, sono il tuo gemello digitale.');
    expect(result.blob).toBe(blob);
    expect(result.cloned).toBe(true);
    expect(mocks.predict).not.toHaveBeenCalled();
    expect(mocks.profiles).not.toHaveBeenCalled();
  });
  it('preserves the generic offline voice for accounts without a trained model', async () => {
    mocks.personal.mockResolvedValue(null);
    const result = await synthesizeOnDevice('Ciao gemello.');
    expect(mocks.predict).toHaveBeenCalledWith({ text: 'Ciao gemello.', voiceId: ON_DEVICE_VOICE_ID });
    expect(result.cloned).toBe(false);
  });
  it('does not leave speech silent if the personal model cannot load', async () => {
    mocks.personal.mockRejectedValue(new Error('offline model unavailable'));
    const result = await synthesizeOnDevice('Ciao gemello.');
    expect(result.blob.size).toBeGreaterThan(0);
    expect(result.cloned).toBe(false);
  });
});