/**
 * Hands the next 24h of alarms/reminders to the phone's own clock
 * (Android AlarmManager / iOS UNUserNotificationCenter) so they ring with the app closed.
 * No-op outside the Capacitor shell; web and WTN keep their current behavior.
 */
import { isCapacitorNative } from './nativePlatform';

export interface NativeAlert { key: string; at: number; title: string; body: string }

const STORE = 'native-local-alerts:';
const MAX_PENDING = 60; // iOS keeps at most 64 pending notifications per app

export function nativeAlertId(group: string, key: string, at: number): number {
  let h = 2166136261;
  for (const c of `${group}|${key}|${at}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 1) || 1; // positive 31-bit int, required by both platforms
}

const queues = new Map<string, Promise<void>>();

/** Replace this group's pending system alerts with the given list. */
export function syncNativeAlerts(group: string, alerts: readonly NativeAlert[]): Promise<void> {
  if (!isCapacitorNative()) return Promise.resolve();
  const run = (queues.get(group) ?? Promise.resolve()).then(() => apply(group, alerts)).catch(() => {});
  queues.set(group, run);
  return run;
}

async function apply(group: string, alerts: readonly NativeAlert[]) {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const now = Date.now();
  const next = alerts.filter(a => a.at > now + 1000).sort((a, b) => a.at - b.at).slice(0, MAX_PENDING)
    .map(a => ({ id: nativeAlertId(group, a.key, a.at), title: a.title, body: a.body, at: a.at }));
  const previous: number[] = JSON.parse(localStorage.getItem(STORE + group) ?? '[]');
  const keep = new Set(next.map(n => n.id));
  const stale = previous.filter(id => !keep.has(id));
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map(id => ({ id })) });
  if (!next.length) { localStorage.setItem(STORE + group, '[]'); return; }
  let perm = await LocalNotifications.checkPermissions();
  // Asked only once the user actually has an alarm or reminder to deliver.
  if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return;
  const fresh = next.filter(n => !previous.includes(n.id));
  if (fresh.length) await LocalNotifications.schedule({
    notifications: fresh.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true } })),
  });
  localStorage.setItem(STORE + group, JSON.stringify(next.map(n => n.id)));
}

