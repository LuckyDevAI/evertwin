import { normalizeTelfyText, validTelfyText } from './telfy-catalog.ts';

// Other voice callers retain their existing character contract.
export function validReminderSpeech(text: unknown, context: unknown): text is string {
  if (typeof text !== 'string') return false;
  if (context === 'telfy') return normalizeTelfyText(text).length > 0 && validTelfyText(text);
  if (context !== undefined) return false;
  return text.length > 0 && text.length <= 1000;
}