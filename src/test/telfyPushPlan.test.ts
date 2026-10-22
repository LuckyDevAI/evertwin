import { describe, expect, it } from 'vitest';
import { telfyPushPlan, TELFY_CHECK_MINUTES, TELFY_CHECKS_PER_DAY } from '../../supabase/functions/_shared/telfy-push-plan';
describe('Programmazione TELFY', () => {
  it('esegue un controllo ogni 10 minuti: 144 in 24 ore', () => {
    expect(TELFY_CHECK_MINUTES).toBe(10);
    expect(TELFY_CHECKS_PER_DAY).toBe(144);
  });
  it('programma il preavviso esattamente 10 minuti prima e la chiamata all’ora dell’evento', () => {
    expect(telfyPushPlan('2026-10-23T00:03:00Z', new Date('2026-10-22T23:50:00Z'), 0)).toEqual([
      { phase: 'prealert', scheduledFor: '2026-10-22T23:53:00.000Z' },
      { phase: 'call', scheduledFor: '2026-10-23T00:03:00.000Z' },
    ]);
  });
  it('non invia un falso preavviso quando mancano meno di 10 minuti', () => {
    expect(telfyPushPlan('2026-10-23T00:03:00Z', new Date('2026-10-22T23:59:00Z'), 0)).toEqual([{ phase: 'call', scheduledFor: '2026-10-23T00:03:00.000Z' }]);
  });
  it('il rinvio mantiene il nuovo orario senza un secondo preavviso', () => {
    expect(telfyPushPlan('2026-10-23T00:20:00Z', new Date('2026-10-23T00:00:00Z'), 1)).toEqual([{ phase: 'call', scheduledFor: '2026-10-23T00:20:00.000Z' }]);
  });
  it('non invia chiamate scadute da oltre 10 minuti', () => {
    expect(telfyPushPlan('2026-10-22T23:40:00Z', new Date('2026-10-23T00:00:00Z'), 0)).toEqual([]);
  });
});