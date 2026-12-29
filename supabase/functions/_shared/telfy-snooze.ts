// Shared by the call screen and the server; PostgreSQL validates the same values in telfy_transition.
export const TELFY_SNOOZE_OPTIONS = [10, 20, 30, 40, 50, 60, 180, 360, 720] as const;

export function validTelfySnooze(minutes: number): boolean {
  return TELFY_SNOOZE_OPTIONS.some(option => option === minutes);
}

export function telfySnoozeLabel(minutes: number, en = false): string {
  if (minutes < 60) return `${minutes} ${en ? 'minutes' : 'minuti'}`;
  const hours = minutes / 60;
  if (en) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return `${hours} ${hours === 1 ? 'ora' : 'ore'}`;
}
