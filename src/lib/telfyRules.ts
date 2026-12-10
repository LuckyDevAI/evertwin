export const TELFY_MINUTES = [0, 10, 20, 30, 40, 50] as const;
export const TELFY_SNOOZE_MINUTES = 10;
export function validateTelfySchedule(days: number[], hour: number, minute: number): boolean {
  return days.length >= 1 && days.length <= 7 && new Set(days).size === days.length
    && days.every(day => Number.isInteger(day) && day >= 1 && day <= 7)
    && Number.isInteger(hour) && hour >= 0 && hour <= 23
    && TELFY_MINUTES.some(value => value === minute);
}
export function telfySnoozeAt(now: Date): string {
  return new Date(now.getTime() + TELFY_SNOOZE_MINUTES * 60_000).toISOString();
}
export function localDateKey(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}
export function isTelfyMissed(call: {status: string}): boolean {
  return call.status === "missed";
}
