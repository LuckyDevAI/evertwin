import { describe, expect, it } from 'vitest';
import { TELFY_DEFAULT_ALERTS, readTelfyAlertPreferences, validTelfyAlertPreferences } from '../../supabase/functions/_shared/telfy-alerts';
describe('Preferenze avvisi Telfy', () => {
  it('ammette massimo tre avvisi inclusa l’ora esatta', () => {
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[1440,120,0]})).toBe(true);
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[1440,120,10,0]})).toBe(false);
  });
  it('consente 24 ore soltanto al Calendario', () => {
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[1440]})).toBe(true);
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, routine:[1440]})).toBe(false);
  });
  it('accetta solo minuti a scatti di dieci e rifiuta duplicati', () => {
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[60,30,10]})).toBe(true);
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[15]})).toBe(false);
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, calendar:[10,10]})).toBe(false);
  });
  it('permette di spegnere tutti gli avvisi di una tipologia', () => {
    expect(validTelfyAlertPreferences({...TELFY_DEFAULT_ALERTS, routine:[]})).toBe(true);
  });
  it('Routine e Promemoria non ricevono automaticamente avvisi di 24 o 2 ore', () => {
    expect(TELFY_DEFAULT_ALERTS.routine).toEqual([10]);
    expect(TELFY_DEFAULT_ALERTS.reminder).toEqual([10,0]);
    expect(TELFY_DEFAULT_ALERTS.calendar).toEqual([120,10]);
    expect(TELFY_DEFAULT_ALERTS.alarm).toEqual([0]);
    expect(TELFY_DEFAULT_ALERTS.timer).toEqual([0]);
  });
  it('restituisce copie indipendenti delle preferenze', () => {
    const preferences=readTelfyAlertPreferences(null);preferences.routine.push(20);
    expect(readTelfyAlertPreferences(null).routine).toEqual([10]);
  });
});