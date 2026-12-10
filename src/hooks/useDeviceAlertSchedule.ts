import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DEVICE_ALERT_CHANGED, DEVICE_ALERT_REFRESH_MS } from '@/lib/deviceAlertSchedule';
import { scheduleBackgroundFire } from './useBackgroundTicker';
import { isCapacitorNative } from '@/lib/nativePlatform';
import { syncNativeAlerts, type NativeAlert } from '@/lib/nativeLocalAlerts';

export const deviceAlertQueryOptions = {
  staleTime: DEVICE_ALERT_REFRESH_MS,
  refetchInterval: false as const,
  refetchOnWindowFocus: false as const,
  refetchOnReconnect: false as const,
  refetchOnMount: 'always' as const,
};

/** Refresh on user/device events, not on short database polling intervals. */
export function useDeviceAlertRefresh(refresh: () => unknown, enabled: boolean, sourceKeys: readonly string[]) {
  const queries = useQueryClient();
  const callback = useRef(refresh);
  callback.current = refresh;
  const sources = sourceKeys.join('|');
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let lastResume = -Infinity;
    let queued: ReturnType<typeof setTimeout> | undefined;
    let removeNative: (() => void) | undefined;
    const run = () => { if (alive) void callback.current(); };
    const resume = () => {
      if (document.visibilityState === 'hidden' || Date.now() - lastResume < 1000) return;
      lastResume = Date.now(); run();
    };
    const changed = () => {
      if (queued !== undefined) clearTimeout(queued);
      queued = setTimeout(run, 0);
    };
    const unsubscribe = queries.getQueryCache().subscribe(event => {
      if (event.type === 'updated' && event.action.type === 'invalidate' && sources.split('|').includes(String(event.query.queryKey[0]))) changed();
    });
    const timer = setInterval(run, DEVICE_ALERT_REFRESH_MS);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener(DEVICE_ALERT_CHANGED, changed);
    window.addEventListener('telfy:settings', changed);
    window.addEventListener('online', resume);
    if (isCapacitorNative()) void import('@capacitor/app').then(async ({ App }) => {
      const listener = await App.addListener('appStateChange', ({ isActive }) => { if (isActive) resume(); });
      if (!alive) await listener.remove(); else removeNative = () => { void listener.remove(); };
    }).catch(() => {});
    return () => {
      alive = false; unsubscribe(); clearInterval(timer);
      if (queued !== undefined) clearTimeout(queued);
      removeNative?.();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener(DEVICE_ALERT_CHANGED, changed);
      window.removeEventListener('telfy:settings', changed);
      window.removeEventListener('online', resume);
    };
  }, [enabled, queries, sources]);
}

/** One device-clock deadline per occurrence; no database access when it fires. */
export function useDeviceAlertDeadlines(times: readonly number[], callback: () => void, enabled: boolean) {
  const ref = useRef(callback); ref.current = callback;
  const key = times.join(',');
  useEffect(() => {
    if (!enabled || !key) return;
    const cancellations = [...new Set(key.split(',').map(Number))].map(at => scheduleBackgroundFire(at, () => ref.current()));
    return () => { for (const cancel of cancellations) cancel(); };
  }, [key, enabled]);
}
/** Mirror the 24h plan into the OS scheduler so it rings with the app closed (native only). */
export function useNativeAlertPlan(group: string, alerts: readonly NativeAlert[], enabled: boolean) {
  const key = alerts.map(a => `${a.key}@${a.at}:${a.title}:${a.body}`).join('|');
  const ref = useRef(alerts); ref.current = alerts;
  useEffect(() => { void syncNativeAlerts(group, enabled ? ref.current : []); }, [group, key, enabled]);
}
