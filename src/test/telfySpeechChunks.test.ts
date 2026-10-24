import {describe,it,expect} from 'vitest';
import {telfySpeechChunks} from '@/lib/telfySpeech';
describe('Telfy — contenuti completi dalle funzioni',()=>{
  it('legge tutte le 420 parole del promemoria senza perdita',()=>{const words=Array.from({length:420},(_,n)=>`parola${n}`);const chunks=telfySpeechChunks(words.join(' '));expect(chunks.map(c=>c.split(' ').length)).toEqual([190,190,40]);expect(chunks.join(' ')).toBe(words.join(' '));});
  it('un testo di 10 parole rimane un unico blocco',()=>expect(telfySpeechChunks(Array(10).fill('testo').join(' '))).toHaveLength(1));
  it('non lascia una parola finale troppo corta per il servizio vocale',()=>{const text=[...Array(190).fill('documenti'),'a'].join(' ');const chunks=telfySpeechChunks(text);expect(chunks.map(c=>c.split(' ').length)).toEqual([189,2]);expect(chunks[1]).toBe('documenti a');expect(chunks.join(' ')).toBe(text);});
});