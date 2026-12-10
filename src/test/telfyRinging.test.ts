import { afterEach, describe, expect, it, vi } from 'vitest';
import { startTelfyRinging, TELFY_PREALERT_RINGS } from '@/lib/telfyRinging';
describe('Telfy — cinque squilli per ogni chiamata', () => {
  afterEach(() => vi.useRealTimers());
  it.each([true,false])('suona cinque volte e termina dopo 15 secondi (preavviso: %s)', prealert => {
    vi.useFakeTimers();
    const ring = vi.fn(); const missed = vi.fn();
    const stop = startTelfyRinging(ring, missed, prealert);
    expect(TELFY_PREALERT_RINGS).toBe(5);
    vi.advanceTimersByTime(12000);
    expect(ring).toHaveBeenCalledTimes(5);
    expect(missed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(missed).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(ring).toHaveBeenCalledTimes(5);
    stop();
  });
  it('non registra come persa una chiamata a cui si risponde', () => {
    vi.useFakeTimers(); const missed = vi.fn();
    const stop = startTelfyRinging(vi.fn(), missed, true);
    vi.advanceTimersByTime(3000); stop(); vi.advanceTimersByTime(60000);
    expect(missed).not.toHaveBeenCalled();
  });
});