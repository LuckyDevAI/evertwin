export const TELFY_ONESIGNAL_APP_ID = '82a5d4c9-72ef-4927-8fcd-9da3918b61d0';
// Confirmed native subscriptions are targeted directly; accounts without one use their external id.
export function telfyPushTarget(userId:string,subscriptionIds:string[]=[]) {
  const ids=[...new Set(subscriptionIds)].slice(0,20);
  if(ids.length) return {include_player_ids:ids};
  return {include_external_user_ids:[userId],channel_for_external_user_ids:'push'};
}
export function telfyPushFailure(status:number,hasId:boolean):string|null {
  if(status>=200&&status<300&&hasId)return null;
  if(status>=200&&status<300)return 'Nessun destinatario push attivo: verifica notifiche e account sul telefono';
  if(status===401||status===403)return 'Invio push rifiutato: verificare configurazione del servizio';
  if(status===429)return 'Servizio push temporaneamente limitato: invio da riprovare';
  return `Invio push rifiutato dal servizio (${status})`;
}
export async function cancelTelfyPush(messageId: string, key: string): Promise<boolean> {
  try {
    const response = await fetch(`https://onesignal.com/api/v1/notifications/${messageId}?app_id=${TELFY_ONESIGNAL_APP_ID}`, { method: 'DELETE', headers: { Authorization: `Basic ${key}` } });
    return response.ok || response.status === 404;
  } catch { return false; }
}
export function telfyCallbackContents() {
  return { it: "Richiamami", en: "Call me back" };
}
export function telfyPushCallAvailable(call: {status: string; attempt: number; due_at: string}, attempt: number, now: number) {
  return call.attempt === attempt && (call.status === "missed" || (["pending", "snoozed", "ringing"].includes(call.status) && Date.parse(call.due_at) >= now - 600_000));
}
