export const TELFY_CHECK_MINUTES = 10;
export const TELFY_PREALERT_MINUTES = 10;
export const TELFY_LOOKAHEAD_MINUTES = 20;
export const TELFY_CHECKS_PER_DAY = 24 * 60 / TELFY_CHECK_MINUTES;
export function telfyPushPlan(dueAt: string, now: Date, attempt: number) {
  const due = new Date(dueAt).getTime();
  if (!Number.isFinite(due)) return [];
  const prealert = due - TELFY_PREALERT_MINUTES * 60_000;
  const notifications: { phase: 'prealert' | 'call'; scheduledFor: string }[] = [];
  // Never send a misleading late "10 minutes" warning or warn again after snoozing.
  if (attempt === 0 && prealert >= now.getTime()) notifications.push({ phase: 'prealert', scheduledFor: new Date(prealert).toISOString() });
  if (due >= now.getTime() - TELFY_CHECK_MINUTES * 60_000) notifications.push({ phase: 'call', scheduledFor: new Date(Math.max(due, now.getTime())).toISOString() });
  return notifications;
}