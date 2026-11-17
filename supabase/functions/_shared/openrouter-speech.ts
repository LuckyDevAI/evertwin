export const OPENROUTER_VOICE_MODEL = 'fish-audio/s2.1-pro-free:free';
export const OPENROUTER_VOICE_PREF = 'telfy_openrouter_voice';
export const OPENROUTER_VOICE_BLOCK = 'telfy_openrouter_block';
export const SPEECH_CHUNK_POINTS = 1200;

export function speechChunks(text: string): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const sentence of text.match(/[^.!?。！？]+[.!?。！？]*\s*|[.!?。！？]+\s*/gu) ?? []) {
    const points = Array.from(sentence);
    if (Array.from(current).length + points.length <= SPEECH_CHUNK_POINTS) {
      current += sentence;
      continue;
    }
    if (current) chunks.push(current);
    current = '';
    for (let offset = 0; offset < points.length; offset += SPEECH_CHUNK_POINTS) {
      const part = points.slice(offset, offset + SPEECH_CHUNK_POINTS).join('');
      if (offset + SPEECH_CHUNK_POINTS < points.length) chunks.push(part);
      else current = part;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function openRouterSpeechBody(text: string) {
  return {
    model: OPENROUTER_VOICE_MODEL, input: text, response_format: 'mp3',
  };
}

/** Gemini PCM: signed 16-bit little-endian, mono, 24 kHz. */
export function pcmToWav(parts: ArrayBuffer[]): Blob {
  const bytes = parts.reduce((size, part) => size + part.byteLength, 0);
  if (!bytes || parts.some(part => part.byteLength % 2 !== 0)) throw new Error('Audio PCM non valido');
  const wav = new ArrayBuffer(44 + bytes);
  const view = new DataView(wav);
  const label = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  label(0, 'RIFF'); view.setUint32(4, 36 + bytes, true); label(8, 'WAVE'); label(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 24000, true); view.setUint32(28, 48000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  label(36, 'data'); view.setUint32(40, bytes, true);
  let offset = 44;
  for (const part of parts) { new Uint8Array(wav, offset, part.byteLength).set(new Uint8Array(part)); offset += part.byteLength; }
  return new Blob([wav], { type: 'audio/wav' });
}

export function mp3Join(parts: ArrayBuffer[]): Blob {
  if (!parts.length || parts.some(part => !part.byteLength)) throw new Error('Audio non valido');
  return new Blob(parts, { type: 'audio/mpeg' });
}
