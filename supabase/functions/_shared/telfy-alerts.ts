export const TELFY_ALERT_CATEGORIES = ['calendar', 'reminder', 'agenda', 'routine', 'alarm', 'timer', 'joke'] as const;
export type TelfyAlertCategory = typeof TELFY_ALERT_CATEGORIES[number];
export type TelfyAlertPreferences = Record<TelfyAlertCategory, number[]>;
export const TELFY_DEFAULT_ALERTS: TelfyAlertPreferences = {
  calendar: [120, 10], reminder: [10, 0], agenda: [10, 0],
  routine: [10], alarm: [0], timer: [0], joke: [0],
};
export function validTelfyAlertPreferences(value: unknown): value is TelfyAlertPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== TELFY_ALERT_CATEGORIES.length) return false;
  return TELFY_ALERT_CATEGORIES.every(category => {
    const offsets = record[category];
    return Array.isArray(offsets) && offsets.length <= 3 && new Set(offsets).size === offsets.length &&
      offsets.every(n => Number.isInteger(n) && n >= 0 && n <= (category === 'calendar' ? 1440 : 1430) && n % 10 === 0);
  });
}
export function readTelfyAlertPreferences(value: unknown): TelfyAlertPreferences {
  const source = validTelfyAlertPreferences(value) ? value : TELFY_DEFAULT_ALERTS;
  return Object.fromEntries(TELFY_ALERT_CATEGORIES.map(key => [key, [...source[key]]])) as TelfyAlertPreferences;
}
export function telfyLeadLabel(minutes: number, en = false): string {
  if (minutes === 0) return en ? 'At event time' : 'All’ora esatta';
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  const parts: string[] = [];
  if (hours) parts.push(`${hours} ${en ? (hours === 1 ? 'hour' : 'hours') : (hours === 1 ? 'ora' : 'ore')}`);
  if (rest) parts.push(`${rest} ${en ? 'minutes' : 'minuti'}`);
  return parts.join(' ');
}