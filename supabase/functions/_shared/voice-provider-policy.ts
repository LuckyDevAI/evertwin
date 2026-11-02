// Application policy, not the provider's billing status. Keep credentials and
// saved voices intact so the paid provider can be restored independently.
export const ELEVENLABS_TTS_ENABLED = false;

/** Split without dropping characters, respecting the GPU endpoint's limit. */
export function splitGpuSpeech(text: string, maxLength = 800): string[] {
  if (!Number.isInteger(maxLength) || maxLength < 2) throw new Error('Invalid speech limit');
  const chunks: string[] = [];
  let remaining = text.trim();
  while (remaining.length > maxLength) {
    const head = remaining.slice(0, maxLength);
    const boundary = head.lastIndexOf(' ');
    const end = boundary > 0 ? boundary : maxLength;
    chunks.push(remaining.slice(0, end));
    remaining = remaining.slice(end).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}