import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { notifyDeviceAlertsChanged } from './deviceAlertSchedule';
export type TelfySettings = Database['public']['Tables']['telfy_settings']['Row'];
export type TelfyCall = Database['public']['Tables']['telfy_calls']['Row'];
export async function telfyAction(action:'test'|'answer'|'snooze'|'complete'|'miss'|'cancel',id?:string,leadMinutes?:10|120|1440,minutes?:number):Promise<TelfyCall> {
  const {data:{session}}=await supabase.auth.getSession();
  if(!session?.access_token) throw new Error('Accedi per usare Telfy');
  const {data,error}=await supabase.functions.invoke('telfy',{body:{action,id,leadMinutes:action==='test'?leadMinutes:undefined,minutes:action==='snooze'?minutes:undefined},headers:{Authorization:`Bearer ${session.access_token}`}});
  if(error || !data?.call) throw new Error(data?.error??'Telfy non disponibile. Riprova.');
  notifyDeviceAlertsChanged();
  return data.call;
}
export function openTelfyCall(call:TelfyCall) {
  window.dispatchEvent(new CustomEvent('telfy:incoming',{detail:call}));
}
export async function loadTelfyDeviceSchedule(): Promise<TelfyCall[]> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return [];
  const { data, error } = await supabase.functions.invoke('telfy', { body: { action: 'schedule' }, headers: { Authorization: `Bearer ${session.access_token}` } });
  if (error || !Array.isArray(data?.calls)) throw new Error('Programmazione Telfy non disponibile');
  return data.calls;
}
