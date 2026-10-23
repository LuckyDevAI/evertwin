import { describe, expect, it } from 'vitest';
import { telfyWordCount, validTelfyText, telfySourceHash, safeTelfyOriginal } from '../../supabase/functions/_shared/telfy-catalog';
import originals from '../../supabase/functions/_shared/telfy-initial-originals.json';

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
  it('il catalogo originale contiene 120 testi unici e 40 per tipo', () => {
    expect(originals).toHaveLength(120);
    expect(new Set(originals.map(joke=>joke.text.toLocaleLowerCase('it'))).size).toBe(120);
    for(const kind of ['barzelletta','battuta','freddura']) expect(originals.filter(joke=>joke.kind===kind)).toHaveLength(40);
  });
  it('tutti i testi originali rispettano il massimo di 190 parole e il filtro', () => {
    for(const joke of originals){ expect(validTelfyText(joke.text)).toBe(true); expect(safeTelfyOriginal(joke.text)).toBe(true); }
  });
  it('il filtro rifiuta profanità esplicita e temi medici',()=>{
    expect(safeTelfyOriginal('Una malattia da curare')).toBe(false);
    expect(safeTelfyOriginal('Questa merda fa schifo')).toBe(false);
    expect(safeTelfyOriginal('La matita vuole arrivare al punto')).toBe(true);
  });
});