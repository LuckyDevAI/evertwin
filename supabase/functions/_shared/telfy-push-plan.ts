export const TELFY_CHECK_MINUTES = 10;
export const TELFY_PREALERT_MINUTES = 10;
export const TELFY_PREALERT_LEADS = [1440, 120, 10] as const;
export const TELFY_LOOKAHEAD_MINUTES = 20;
export const TELFY_CHECKS_PER_DAY = 24 * 60 / TELFY_CHECK_MINUTES;
export function telfyPushPlan(dueAt: string, now: Date, attempt: number, leadMinutes = 0) {
  const due = new Date(dueAt).getTime();
  if (!Number.isFinite(due)) return [];
  const notifications: { phase: 'prealert' | 'call'; scheduledFor: string }[] = [];
  // Prealerts now have their own call row and history. Never duplicate them here.
  if (leadMinutes > 0 && attempt === 0 && due < now.getTime() - 30_000) return [];
  if (due >= now.getTime() - TELFY_CHECK_MINUTES * 60_000) notifications.push({ phase: 'call', scheduledFor: new Date(Math.max(due, now.getTime())).toISOString() });
  return notifications;
}