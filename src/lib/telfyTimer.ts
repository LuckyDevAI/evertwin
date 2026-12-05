import { supabase } from '@/integrations/supabase/client';
import { notifyDeviceAlertsChanged } from './deviceAlertSchedule';

// Serial per-countdown writes prevent a slow start from undoing a later pause/reset.
export function createTelfyTimerLink() {
  const sourceId = `timer:${crypto.randomUUID()}`;
  let pending: Promise<unknown> = Promise.resolve();
  const write = (task: () => Promise<unknown>) => {
    const next = pending.catch(() => {}).then(task);
    pending = next;
    return next;
  };
  return {
    schedule(userId: string, dueAt: number) {
      return write(async () => {
        const { error } = await supabase.from('telfy_function_events').upsert({ user_id: userId, source: 'timer', source_id: sourceId, due_at: new Date(dueAt).toISOString(), message: 'Timer: il conto alla rovescia è terminato.', active: true }, { onConflict: 'user_id,source,source_id' });
        if (error) throw error;
        notifyDeviceAlertsChanged();
      });
    },
    cancel(userId: string) {
      return write(async () => {
        const { error } = await supabase.from('telfy_function_events').update({ active: false }).eq('user_id', userId).eq('source', 'timer').eq('source_id', sourceId);
        if (error) throw error;
        notifyDeviceAlertsChanged();
      });
    },
  };
}