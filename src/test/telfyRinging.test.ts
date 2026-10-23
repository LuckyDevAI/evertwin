import { afterEach, describe, expect, it, vi } from 'vitest';
import { startTelfyRinging, TELFY_PREALERT_RINGS } from '@/lib/telfyRinging';
describe('Telfy — tre squilli di preavviso', () => {
  afterEach(() => vi.useRealTimers());
  it('suona tre volte e segna la chiamata persa dopo il terzo squillo', () => {
    vi.useFakeTimers();
    const ring = vi.fn(); const missed = vi.fn();
    const stop = startTelfyRinging(ring, missed, true);
    expect(TELFY_PREALERT_RINGS).toBe(3);
    vi.advanceTimersByTime(6000);
    expect(ring).toHaveBeenCalledTimes(3);
    expect(missed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(missed).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(ring).toHaveBeenCalledTimes(3);
    stop();
  });
  it('non registra come persa una chiamata a cui si risponde', () => {
    vi.useFakeTimers(); const missed = vi.fn();
    const stop = startTelfyRinging(vi.fn(), missed, true);
    vi.advanceTimersByTime(3000); stop(); vi.advanceTimersByTime(60000);
    expect(missed).not.toHaveBeenCalled();
  });
});