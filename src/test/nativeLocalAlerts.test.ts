import { describe, it, expect } from 'vitest';
import { nativeAlertId } from '@/lib/nativeLocalAlerts';
describe('native alert ids', () => {
  it('are stable positive 31-bit ints and differ per occurrence', () => {
    const a = nativeAlertId('alarms', 'x', 1000);
    expect(a).toBe(nativeAlertId('alarms', 'x', 1000));
    expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(2 ** 31);
    expect(a).not.toBe(nativeAlertId('alarms', 'x', 2000));
    expect(a).not.toBe(nativeAlertId('health', 'x', 1000));
  });
});
