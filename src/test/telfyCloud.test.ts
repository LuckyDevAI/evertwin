import {describe,it,expect} from 'vitest';
import {localDateKey} from '@/lib/telfyRules';
// Run with the managed test session; never log or persist its credentials.
const sessionJSON=process.env.LOVABLE_BROWSER_SUPABASE_SESSION_JSON;
const session=sessionJSON?JSON.parse(sessionJSON):null;
const url=import.meta.env.VITE_SUPABASE_URL;
const headers={'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${session?.access_token??''}`};
async function action(action:string,id?:string){
  const response=await fetch(`${url}/functions/v1/telfy`,{method:'POST',headers,body:JSON.stringify({action,id})});
  const data=await response.json();return {status:response.status,...data};
}
describe.skipIf(!session)('Telfy — regole verificate nel Cloud',()=>{
  it('assegna esattamente la stessa battuta in due chiamate nello stesso giorno dell’account',async()=>{
    const first=await action('test');expect(first.status).toBe(200);
    const a=await action('answer',first.call.id);expect(a.status).toBe(200);expect(a.call.joke_id).toBeGreaterThan(0);
    await action('complete',first.call.id);
    const second=await action('test');const b=await action('answer',second.call.id);
    expect(b.status).toBe(200);expect(b.call.joke_id).toBe(a.call.joke_id);
    const settings=await (await fetch(`${url}/rest/v1/telfy_settings?user_id=eq.${session.user.id}&select=timezone`,{headers})).json();
    const day=localDateKey(new Date(first.call.created_at),settings[0]?.timezone??'Europe/Rome');
    const used=await (await fetch(`${url}/rest/v1/telfy_usage?user_id=eq.${session.user.id}&used_date=eq.${day}&select=joke_id`,{headers})).json();
    expect(used).toEqual([{joke_id:a.call.joke_id}]);
    await action('complete',second.call.id);
  },60000);
  it('rinvia la stessa chiamata di 10 minuti e impedisce la risposta anticipata',async()=>{
    const test=await action('test');expect(test.status).toBe(200);
    const start=Date.now();const result=await action('snooze',test.call.id);const end=Date.now();
    expect(result.status).toBe(200);expect(result.call.id).toBe(test.call.id);expect(result.call.attempt).toBe(1);expect(result.call.status).toBe('snoozed');
    const due=new Date(result.call.due_at).getTime();
    expect(due-start).toBeGreaterThanOrEqual(10*60000-1000);expect(due-end).toBeLessThanOrEqual(10*60000+1000);
    expect((await action('answer',test.call.id)).status).toBe(409);
    // Snooze ripetuto è idempotente: un secondo tocco o un altro dispositivo non deve fallire.
    const again=await action('snooze',test.call.id);
    expect(again.status).toBe(200);expect(again.call.id).toBe(test.call.id);expect(again.call.status).toBe('snoozed');
    expect((await action('cancel',test.call.id)).status).toBe(200);
  },60000);
  it('protegge anche la coda dei preavvisi dall’accesso diretto dell’account',async()=>{
    const response=await fetch(`${url}/rest/v1/telfy_push_queue?select=id&limit=1`,{headers});
    expect(response.status).toBe(403);
  },30000);
  it('nega l’accesso senza autenticazione e non espone una chiamata estranea',async()=>{
    const response=await fetch(`${url}/functions/v1/telfy`,{method:'POST',headers:{'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({action:'test'})});
    expect(response.status).toBe(401);
    expect((await action('answer','00000000-0000-4000-8000-000000000001')).status).toBe(404);
  },30000);
});