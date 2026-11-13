export interface PersonalVoiceManifest {
  version: 1;
  name: string;
  modelPath: string;
  configPath: string;
  sha256: string;
  size: number;
}

export interface PiperConfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: Record<string, number[]>;
  speaker_id_map: Record<string, number>;
}

/** Never accept another account's model path, signed URL or remote URL. */
export function isPersonalVoiceManifest(value: unknown, userId: string): value is PersonalVoiceManifest {
  if (!value || typeof value !== 'object') return false;
  const m = value as Partial<PersonalVoiceManifest>;
  const prefix = `${userId}/piper/`;
  const validPath = (path: unknown, suffix: string) => typeof path === 'string'
    && path.startsWith(prefix) && path.endsWith(suffix)
    && !path.includes('..') && !path.includes('://') && !/[?#\\]/.test(path);
  return m.version === 1 && typeof m.name === 'string' && m.name.length > 0
    && validPath(m.modelPath, '.onnx') && validPath(m.configPath, '.onnx.json')
    && typeof m.sha256 === 'string' && /^[a-f0-9]{64}$/.test(m.sha256)
    && typeof m.size === 'number' && Number.isSafeInteger(m.size) && m.size > 0;
}

export function isPiperConfig(value: unknown): value is PiperConfig {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<PiperConfig>;
  const rate = c.audio?.sample_rate;
  return typeof rate === 'number' && rate >= 8000 && rate <= 48000
    && typeof c.espeak?.voice === 'string'
    && [c.inference?.noise_scale, c.inference?.length_scale, c.inference?.noise_w]
      .every(n => typeof n === 'number' && Number.isFinite(n))
    && !!c.phoneme_id_map && Array.isArray(c.phoneme_id_map['_'])
    && !!c.speaker_id_map && Object.keys(c.speaker_id_map).length === 0;
}