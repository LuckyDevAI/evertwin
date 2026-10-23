export const TELFY_MAX_WORDS = 190;
export const TELFY_KINDS = ['barzelletta', 'battuta', 'freddura'] as const;
export type TelfyJokeKind = typeof TELFY_KINDS[number];

export function normalizeTelfyText(text: string): string {
  return text.trim().replace(/[\s\u00a0\u202f]+/gu, ' ');
}

export function telfyWordCount(text: string): number {
  const normalized = normalizeTelfyText(text);
  return normalized ? normalized.split(' ').length : 0;
}

export function validTelfyText(text: string): boolean {
  return normalizeTelfyText(text).length >= 3 && telfyWordCount(text) <= TELFY_MAX_WORDS;
}

export async function telfySourceHash(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeTelfyText(text).toLocaleLowerCase('it'));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}