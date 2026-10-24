import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TimerManager from '@/components/TimerManager';
import { useAlarmNotifications } from '@/hooks/useAlarmNotifications';
import { useReminderNotifications } from '@/hooks/useReminderNotifications';
import { useTelfyAlertMode } from '@/hooks/useTelfyAlertMode';
import { TELFY_DEFAULT_ALERTS, type TelfyAlertPreferences } from '../../supabase/functions/_shared/telfy-alerts';

const mock = vi.hoisted(() => ({
  settings: null as { reminders_enabled: boolean; alert_preferences: TelfyAlertPreferences } | null,
  userId: 'account-a' as string | null,
  authChanged: null as null | ((event: string, session: unknown) => void),
  ticks: [] as (() => void)[],
  fire: null as (() => void) | null,
  beep: vi.fn(), vibrate: vi.fn(), notify: vi.fn(), speech: vi.fn(), push: vi.fn(),
  schedule: vi.fn(), cancel: vi.fn(), mark: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: {
    getSession: async () => ({ data: { session: mock.userId ? { user: { id: mock.userId } } : null } }),
    getUser: async () => ({ data: { user: mock.userId ? { id: mock.userId } : null } }),
    onAuthStateChange: (callback: typeof mock.authChanged) => { mock.authChanged = callback; return { data: { subscription: { unsubscribe: vi.fn() } } }; },
  },
  from: (table: string) => {
    const rows = table === 'alarms' ? [{ id: 'alarm-a', title: 'Sveglia', alarm_time: '08:00:00', days_of_week: [6], is_active: true }]
      : [{ id: 'reminder-a', title: 'Promemoria', description: 'Prova', remind_at: '2026-10-24T08:00:00Z', recurrence_type: 'once', last_triggered_at: null, is_active: true }];
    const query = {
      select: () => query, eq: () => query,
      maybeSingle: async () => ({ data: structuredClone(mock.settings), error: null }),
      update: (data: unknown) => { mock.mark(data); return query; },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(resolve),
    };
    return query;
  },
} }));
vi.mock('@/hooks/useBackgroundTicker', () => ({
  useBackgroundTicker: (callback: () => void) => { mock.ticks.push(callback); },
  scheduleBackgroundFire: (_time: number, callback: () => void) => { mock.fire = callback; return vi.fn(); },
}));
vi.mock('@/lib/telfyTimer', () => ({ createTelfyTimerLink: () => ({ schedule: mock.schedule, cancel: mock.cancel }) }));
vi.mock('@/lib/backgroundNotify', () => ({ ensureNotificationPermission: vi.fn(), playBeep: mock.beep, vibrate: mock.vibrate, showSystemNotification: mock.notify }));
vi.mock('@/hooks/usePushNotifications', () => ({ usePushNotifications: () => ({ isSubscribed: true, isPushSubscribed: true, sendPush: mock.push }) }));
vi.mock('@/lib/twinVoice', () => ({ speakWithTwinVoice: mock.speech }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() } }));

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Date, 'now').mockReturnValue(new Date('2026-10-24T08:00:00Z').getTime());
  // Alarm/reminder checks use the Date constructor; preserve real timers for query updates.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-24T08:00:00Z'));
  mock.userId = 'account-a'; mock.ticks = []; mock.fire = null; mock.authChanged = null;
  mock.settings = { reminders_enabled: true, alert_preferences: { ...TELFY_DEFAULT_ALERTS } };
  mock.schedule.mockResolvedValue(undefined); mock.cancel.mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Avviso ordinario quando Telfy non chiama all’ora esatta', () => {
  it.each([{offsets:[]}, {offsets:[10]}, {offsets:[120,10]}])('Sveglia suona alle 08:00 con avvisi $offsets', async ({offsets}) => {
    if (!mock.settings) throw new Error('Missing settings');
    mock.settings.alert_preferences.alarm = offsets;
    renderHook(useAlarmNotifications, { wrapper: wrapper() });
    await waitFor(() => { act(() => mock.ticks.at(-1)?.()); expect(mock.beep).toHaveBeenCalledWith(880, 800); });
    expect(mock.vibrate).toHaveBeenCalledWith([400, 200, 400, 200, 400]);
    expect(mock.notify).toHaveBeenCalledTimes(1);
  });
  it('Sveglia non duplica il suono della chiamata Telfy con offset zero', async () => {
    const hook = renderHook(() => ({ mode: useTelfyAlertMode(), alarm: useAlarmNotifications() }), { wrapper: wrapper() });
    await waitFor(() => expect(hook.result.current.mode.atEvent.alarm).toBe(true));
    act(() => mock.ticks.at(-1)?.());
    expect(mock.beep).not.toHaveBeenCalled(); expect(mock.notify).not.toHaveBeenCalled();
  });
  it.each([{offsets:[]}, {offsets:[10]}, {offsets:[60,20]}])('Timer suona alla scadenza con avvisi $offsets', async ({offsets}) => {
    if (!mock.settings) throw new Error('Missing settings');
    mock.settings.alert_preferences.timer = offsets;
    let loaded = false;
    function TimerCase() {
      const mode = useTelfyAlertMode();
      loaded = mode.userId === 'account-a' && mode.ready;
      return <TimerManager />;
    }
    render(<TimerCase />, { wrapper: wrapper() });
    await waitFor(() => expect(loaded).toBe(true));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Avvia' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    await waitFor(() => expect(mock.fire).toEqual(expect.any(Function)));
    act(() => mock.fire?.());
    expect(mock.beep).toHaveBeenCalledWith(880, 800);
    expect(mock.notify).toHaveBeenCalledTimes(1);
    expect(mock.vibrate).toHaveBeenCalledWith([400, 200, 400]);
  });
  it('Timer non duplica il suono della chiamata Telfy con offset zero', async () => {
    let loaded = false;
    function TimerCase() {
      const mode = useTelfyAlertMode();
      loaded = mode.userId === 'account-a' && mode.ready;
      return <TimerManager />;
    }
    render(<TimerCase />, { wrapper: wrapper() });
    await waitFor(() => expect(loaded).toBe(true));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Avvia' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    await waitFor(() => expect(mock.fire).toEqual(expect.any(Function)));
    act(() => mock.fire?.());
    expect(mock.beep).not.toHaveBeenCalled(); expect(mock.notify).not.toHaveBeenCalled();
  });
  it('Timer mantiene il suono ordinario se il collegamento Telfy fallisce', async () => {
    mock.schedule.mockRejectedValue(new Error('Unavailable'));
    let loaded = false;
    function TimerCase() {
      const mode = useTelfyAlertMode();
      loaded = mode.userId === 'account-a' && mode.ready;
      return <TimerManager />;
    }
    render(<TimerCase />, { wrapper: wrapper() });
    await waitFor(() => expect(loaded).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    await act(async () => { await Promise.resolve(); });
    act(() => mock.fire?.());
    expect(mock.beep).toHaveBeenCalledWith(880, 800);
    expect(mock.notify).toHaveBeenCalledTimes(1);
  });
  it('Timer rilegge Nessuno se cambia durante il conto alla rovescia', async () => {
    let loaded = false;
    let exact = false;
    function TimerCase() {
      const mode = useTelfyAlertMode();
      loaded = mode.userId === 'account-a' && mode.ready;
      exact = mode.atEvent.timer;
      return <TimerManager />;
    }
    render(<TimerCase />, { wrapper: wrapper() });
    await waitFor(() => expect(loaded).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Avvia' }));
    if (!mock.settings) throw new Error('Missing settings');
    mock.settings.alert_preferences.timer = [];
    act(() => window.dispatchEvent(new Event('telfy:settings')));
    await waitFor(() => expect(exact).toBe(false));
    act(() => mock.fire?.());
    expect(mock.beep).toHaveBeenCalledWith(880, 800);
    expect(mock.notify).toHaveBeenCalledTimes(1);
  });
  it.each([{offsets:[]}, {offsets:[10]}])('Promemoria avvisa senza lettura automatica con avvisi $offsets', async ({offsets}) => {
    if (!mock.settings) throw new Error('Missing settings');
    mock.settings.alert_preferences.reminder = offsets;
    renderHook(useReminderNotifications, { wrapper: wrapper() });
    await waitFor(() => { act(() => mock.ticks.at(-1)?.()); expect(mock.beep).toHaveBeenCalledWith(720, 500); });
    expect(mock.notify).toHaveBeenCalledTimes(1);
    expect(mock.speech).not.toHaveBeenCalled();
    expect(mock.mark).toHaveBeenCalledTimes(1);
  });
  it('Promemoria non duplica l’avviso Telfy all’ora esatta', async () => {
    const hook = renderHook(() => ({ mode: useTelfyAlertMode(), reminder: useReminderNotifications() }), { wrapper: wrapper() });
    await waitFor(() => expect(hook.result.current.mode.atEvent.reminder).toBe(true));
    act(() => mock.ticks.at(-1)?.());
    expect(mock.notify).not.toHaveBeenCalled(); expect(mock.speech).not.toHaveBeenCalled();
    expect(mock.mark).not.toHaveBeenCalled();
  });
  it('rilegge le preferenze salvate senza usare quelle del precedente account', async () => {
    const hook = renderHook(useTelfyAlertMode, { wrapper: wrapper() });
    await waitFor(() => expect(hook.result.current.atEvent.alarm).toBe(true));
    if (!mock.settings) throw new Error('Missing settings');
    mock.settings.alert_preferences.alarm = [];
    act(() => window.dispatchEvent(new Event('telfy:settings')));
    await waitFor(() => expect(hook.result.current.atEvent.alarm).toBe(false));
    mock.userId = null;
    act(() => mock.authChanged?.('SIGNED_OUT', null));
    expect(hook.result.current.enabled).toBe(false);
    expect(hook.result.current.atEvent.timer).toBe(false);
  });
});