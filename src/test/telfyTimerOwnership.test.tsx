import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TimerManager from '@/components/TimerManager';

const mock = vi.hoisted(() => ({
  mode: { userId: 'account-a' as string | null, enabled: true, ready: true, atEvent: { timer: true } },
  schedule: vi.fn(), cancel: vi.fn(), cancelBackground: vi.fn(),
}));
vi.mock('@/hooks/useTelfyAlertMode', () => ({ useTelfyAlertMode: () => mock.mode }));
vi.mock('@/lib/telfyTimer', () => ({ createTelfyTimerLink: () => ({ schedule: mock.schedule, cancel: mock.cancel }) }));
vi.mock('@/hooks/useBackgroundTicker', () => ({ scheduleBackgroundFire: () => mock.cancelBackground }));
vi.mock('@/lib/backgroundNotify', () => ({ ensureNotificationPermission: vi.fn(), showSystemNotification: vi.fn(), playBeep: vi.fn(), vibrate: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  mock.mode = { userId: 'account-a', enabled: true, ready: true, atEvent: { timer: true } };
  mock.schedule.mockResolvedValue(undefined);
  mock.cancel.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('Telfy — account del Timer', () => {
  it.each(['account-b', null])('ferma e annulla l’avviso dell’account precedente al passaggio a %s', (next) => {
    const view = render(<TimerManager />);
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    expect(mock.schedule).toHaveBeenCalledWith('account-a', expect.any(Number));
    mock.mode = { userId: next, enabled: !!next, ready: true, atEvent: { timer: !!next } };
    view.rerender(<TimerManager />);
    expect(mock.cancel).toHaveBeenCalledWith('account-a');
    expect(mock.cancelBackground).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Pausa' })).toBeNull();
    expect(mock.schedule).toHaveBeenCalledTimes(1);
  });

  it('spegnere Telfy annulla il suo avviso ma lascia in corso il Timer', () => {
    const view = render(<TimerManager />);
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    mock.mode = { userId: 'account-a', enabled: false, ready: true, atEvent: { timer: false } };
    view.rerender(<TimerManager />);
    expect(mock.cancel).toHaveBeenCalledWith('account-a');
    expect(screen.getByRole('button', { name: 'Pausa' })).toBeEnabled();
    expect(mock.cancelBackground).not.toHaveBeenCalled();
  });
});