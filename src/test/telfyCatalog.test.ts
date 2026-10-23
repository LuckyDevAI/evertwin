import { describe, expect, it } from 'vitest';
import { telfyWordCount, validTelfyText, telfySourceHash } from '../../supabase/functions/_shared/telfy-catalog';

describe('Telfy — limite delle battute', () => {
  it('accetta esattamente 190 parole', () => {
    expect(validTelfyText(Array(190).fill('parola').join(' '))).toBe(true);
  });
  it('rifiuta 191 parole senza troncare la battuta', () => {
    expect(validTelfyText(Array(191).fill('parola').join(' '))).toBe(false);
  });
  it.each([10, 20, 30])('accetta una battuta breve di %i parole', words => {
    expect(validTelfyText(Array(words).fill('parola').join(' '))).toBe(true);
  });
  it('non aggiunge un limite di caratteri inferiore alle 190 parole', () => {
    expect(validTelfyText(Array(190).fill('precipitevolissimevolmente').join(' '))).toBe(true);
  });
  it('conta allo stesso modo spazi ripetuti, a capo e spazi non separabili', () => {
    expect(telfyWordCount(' Uno\n due\t tre\u00a0quattro\u202fcinque ')).toBe(5);
  });
  it('deduplica contenuti con maiuscole e spazi diversi', async () => {
    expect(await telfySourceHash('CIAO   mondo')).toBe(await telfySourceHash('ciao\nmondo'));
    expect(await telfySourceHash('ciao mondo')).not.toBe(await telfySourceHash('ciao mare'));
  });
});