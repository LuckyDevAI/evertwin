export const DEVICE_ALERT_REFRESH_MS = 20 * 60 * 60 * 1000;
export const DEVICE_ALERT_HORIZON_MS = 24 * 60 * 60 * 1000;
export const DEVICE_ALERT_CHANGED = 'device-alerts:changed';

export function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Expand wall-clock reminders on the device, including midnight and DST. */
export function dailyAlertTimes(time: string, days: number[], now = Date.now(), start?: string | null, end?: string | null): number[] {
  const [hour, minute] = time.slice(0, 5).split(':').map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return [];
  const times: number[] = [];
  for (let offset = -1; offset <= 2; offset++) {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    date.setHours(hour, minute, 0, 0);
    const day = localDateKey(date);
    const at = date.getTime();
    if (date.getHours() !== hour || date.getMinutes() !== minute) continue;
    if (days.includes(date.getDay()) && (!start || day >= start) && (!end || day <= end) && at > now - 60000 && at <= now + DEVICE_ALERT_HORIZON_MS) times.push(Math.max(now, at));
  }
  return [...new Set(times)];
}

export function reminderAlertTimes(reminders: readonly { remind_at: string; last_triggered_at: string | null; recurrence_type?: string; recurrence_days?: number[] | null }[], now = Date.now()): number[] {
  return reminders.flatMap(reminder => {
    const original = new Date(reminder.remind_at);
    const last = reminder.last_triggered_at ? Date.parse(reminder.last_triggered_at) : -Infinity;
    if (!reminder.recurrence_type || reminder.recurrence_type === 'once') {
      const at = original.getTime();
      return !reminder.last_triggered_at && at > now - 60000 && at <= now + DEVICE_ALERT_HORIZON_MS ? [Math.max(now, at)] : [];
    }
    const dates: number[] = [];
    for (let offset = -1; offset <= 2; offset++) {
      const date = new Date(now); date.setDate(date.getDate() + offset);
      date.setHours(original.getHours(), original.getMinutes(), original.getSeconds(), 0);
      if (date.getHours() !== original.getHours()) continue;
      const matches = reminder.recurrence_type === 'daily'
        || (reminder.recurrence_type === 'weekly' && (reminder.recurrence_days ?? [original.getDay()]).includes(date.getDay()))
        || (reminder.recurrence_type === 'monthly' && date.getDate() === original.getDate())
        || (reminder.recurrence_type === 'yearly' && date.getMonth() === original.getMonth() && date.getDate() === original.getDate());
      const at = date.getTime();
      if (matches && at >= original.getTime() && at > last && at > now - 60000 && at <= now + DEVICE_ALERT_HORIZON_MS) dates.push(Math.max(now, at));
    }
    return [...new Set(dates)];
  });
}

export function notifyDeviceAlertsChanged(): void {
  window.dispatchEvent(new Event(DEVICE_ALERT_CHANGED));
}