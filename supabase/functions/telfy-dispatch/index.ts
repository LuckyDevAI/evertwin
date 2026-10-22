import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { safeEqual } from '../_shared/safe-equal.ts';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return json({error:'Method not allowed'},405);
  const url=Deno.env.get('SUPABASE_URL'); const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const pushKey=Deno.env.get('ONESIGNAL_REST_API_KEY');
  const token=req.headers.get('x-telfy-secret');
  if(!url || !key || !pushKey) return json({error:'Service unavailable'},503);
  if(!token) return json({error:'Unauthorized'},401);
  const db=createClient(url,key);
  const {data:config,error:configError}=await db.from('telfy_dispatch_config').select('token').eq('id',1).single();
  if(configError || !config || !safeEqual(token,config.token)) return json({error:'Unauthorized'},401);
  try {
    const {error:enqueueError}=await db.rpc('telfy_enqueue_due');
    if(enqueueError) throw enqueueError;
    const {data:calls,error}=await db.from('telfy_calls').select('*').in('status',['pending','snoozed','ringing']).lte('due_at',new Date().toISOString()).gte('due_at',new Date(Date.now()-300_000).toISOString()).is('push_sent_at',null).lt('push_attempts',3).order('due_at').limit(100);
    if(error) throw error;
    let sent=0;
    for(const call of calls??[]) {
      // Compare-and-swap attempt protects overlapping dispatchers; OneSignal idempotency prevents repeat delivery after network timeouts.
      const {data:claimed}=await db.from('telfy_calls').update({push_attempts:call.push_attempts+1}).eq('id',call.id).eq('push_attempts',call.push_attempts).in('status',['pending','snoozed','ringing']).select('id').maybeSingle();
      if(!claimed) continue;
      const pushId=call.push_id??crypto.randomUUID();
      await db.from('telfy_calls').update({push_id:pushId}).eq('id',call.id);
      try {
        const res=await fetch('https://onesignal.com/api/v1/notifications',{method:'POST',headers:{Authorization:`Basic ${pushKey}`,'Content-Type':'application/json'},body:JSON.stringify({app_id:'82a5d4c9-72ef-4927-8fcd-9da3918b61d0',include_aliases:{external_id:[call.user_id]},target_channel:'push',headings:{it:'Mio Gemello · Telfy',en:'My Twin · Telfy'},contents:{it:'Chiamata virtuale in arrivo. Tocca per rispondere.',en:'Incoming virtual call. Tap to answer.'},url:`https://gemellodigitale.io/home?tab=telfy&telfyCall=${call.id}`,data:{tab:'telfy',telfyCall:call.id,event_id:`${call.id}:${call.attempt}`},priority:10,ttl:300,ios_badgeType:'Increase',ios_badgeCount:1,idempotency_key:pushId})});
        const result=await res.json();
        if(!res.ok || !result.id) throw new Error(`Push ${res.status}`);
        await db.from('telfy_calls').update({status:'ringing',push_sent_at:new Date().toISOString(),push_error:null}).eq('id',call.id).in('status',['pending','snoozed','ringing']);
        sent++;
      } catch { await db.from('telfy_calls').update({push_error:'Notifica non consegnata: controllare iscrizione OneSignal'}).eq('id',call.id); }
    }
    return json({sent,processed:calls?.length??0});
  } catch { return json({error:'Dispatch failed'},500); }
});