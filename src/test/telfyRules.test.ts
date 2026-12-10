import { describe, it, expect } from 'vitest';
import { localDateKey, telfySnoozeAt, validateTelfySchedule, TELFY_MINUTES, isTelfyMissed } from '@/lib/telfyRules';
describe('Regole Telfy', () => {
  it('mostra come persa solo la chiamata conclusa, non quella in attesa di riprova',()=>{
    expect(isTelfyMissed({status:'missed'})).toBe(true);
    for(const status of ['pending','ringing','snoozed','answered','completed','cancelled'])expect(isTelfyMissed({status})).toBe(false);
  });
  it('accetta solo ore da 00 a 23', () => {
    expect(validateTelfySchedule([1], 0, 0)).toBe(true);
    expect(validateTelfySchedule([1], 23, 0)).toBe(true);
    expect(validateTelfySchedule([1], 24, 0)).toBe(false);
    expect(validateTelfySchedule([1], -1, 0)).toBe(false);
  });
  it('accetta esclusivamente i sei minuti richiesti', () => {
    expect(TELFY_MINUTES).toEqual([0,10,20,30,40,50]);
    for (let minute=0; minute<60; minute++) expect(validateTelfySchedule([1], 20, minute)).toBe([0,10,20,30,40,50].includes(minute));
  });
  it('richiede almeno uno dei sette giorni e rifiuta duplicati', () => {
    expect(validateTelfySchedule([1,2,3,4,5,6,7], 20, 0)).toBe(true);
    expect(validateTelfySchedule([], 20, 0)).toBe(false);
    expect(validateTelfySchedule([0], 20, 0)).toBe(false);
    expect(validateTelfySchedule([8], 20, 0)).toBe(false);
    expect(validateTelfySchedule([1,1], 20, 0)).toBe(false);
  });
  it('rinvia esattamente di 10 minuti anche a cavallo di mezzanotte', () => {
    expect(telfySnoozeAt(new Date('2026-10-22T23:50:00Z'))).toBe('2026-10-23T00:00:00.000Z');
  });
  it('determina il giorno personale dal fuso salvato, non da UTC', () => {
    expect(localDateKey(new Date('2026-10-22T23:00:00Z'), 'Europe/Rome')).toBe('2026-10-23');
    expect(localDateKey(new Date('2026-10-22T23:00:00Z'), 'America/New_York')).toBe('2026-10-22');
  });
});