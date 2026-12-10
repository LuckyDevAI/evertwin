import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { safeEqual } from '../_shared/safe-equal.ts';
import { TELFY_LOOKAHEAD_MINUTES, telfyPushPlan } from '../_shared/telfy-push-plan.ts';
import { cancelTelfyPush, TELFY_ONESIGNAL_APP_ID, telfyPushTarget, telfyPushFailure, telfyCallbackContents, telfyPushCallAvailable } from '../_shared/telfy-push.ts';
import { loadTelfyCalendar } from '../_shared/telfy-calendar-feed.ts';
import { telfyLeadLabel } from '../_shared/telfy-alerts.ts';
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
    const {data:owners}=await db.from('telfy_settings').select('user_id,timezone').eq('reminders_enabled',true);
    if(owners?.length){
      const zones=new Map(owners.map(owner=>[owner.user_id,owner.timezone]));
      const {data:connections}=await db.from('calendar_connections').select('*').eq('is_active',true).in('user_id',owners.map(owner=>owner.user_id)).or(`last_synced_at.is.null,last_synced_at.lt.${new Date(Date.now()-600000).toISOString()}`).limit(10);
      for(const connection of connections??[])try{
        const events=await loadTelfyCalendar(connection,Deno.env.get('CALENDAR_CRYPTO_KEY')??'',zones.get(connection.user_id)??'Europe/Rome');
        const {error}=await db.rpc('telfy_reconcile_calendar',{_user_id:connection.user_id,_connection_id:connection.id,_events:events.filter(e=>!e.allDay).map(e=>({source_id:`${connection.id}:${e.source_id}`,due_at:e.dtstart,message:`Mio Calendario: ${e.summary}${e.description?`. ${e.description}`:''}${e.location?`. ${e.location}`:''}`}))});
        if(error)throw error;
      }catch{console.warn('Telfy calendar sync unavailable');}
    }
    const {error:enqueueError}=await db.rpc('telfy_enqueue_due');
    if(enqueueError) throw enqueueError;
    const now=new Date();
    const {data:cancellations,error:cancelError}=await db.from('telfy_push_queue').select('*').eq('state','cancel_pending').limit(100);
    if(cancelError)throw cancelError;
    for(const item of cancellations??[]) {
      if(!item.message_id || await cancelTelfyPush(item.message_id,pushKey)) await db.from('telfy_push_queue').update({state:'cancelled',updated_at:now.toISOString()}).eq('id',item.id).eq('state','cancel_pending');
    }
    const {data:calls,error}=await db.from('telfy_calls').select('*').in('status',['pending','snoozed','ringing']).lte('due_at',new Date(now.getTime()+TELFY_LOOKAHEAD_MINUTES*60_000).toISOString()).gte('due_at',new Date(now.getTime()-600_000).toISOString()).order('due_at').limit(100);
    if(error) throw error;
    for(const call of calls??[]) {
      const plan=telfyPushPlan(call.due_at,now,call.attempt,call.lead_minutes);
      for(const item of plan) {
        const {error:queueError}=await db.from('telfy_push_queue').upsert({call_id:call.id,user_id:call.user_id,attempt:call.attempt,phase:item.phase,scheduled_for:item.scheduledFor},{onConflict:'call_id,attempt,phase',ignoreDuplicates:true});
        if(queueError)throw queueError;
      }
    }
    const {data:queue,error:queueError}=await db.from('telfy_push_queue').select('*').in('state',['pending','failed','sending']).lt('attempts',3).order('scheduled_for').limit(200);
    if(queueError)throw queueError;
    let sent=0;
    for(const item of queue??[]) {
      if(item.state==='sending' && new Date(item.updated_at).getTime()>now.getTime()-120_000)continue;
      const {data:call}=await db.from('telfy_calls').select('*').eq('id',item.call_id).eq('user_id',item.user_id).maybeSingle();
      if(!call || !telfyPushCallAvailable(call,item.attempt,now.getTime())) {
        await db.from('telfy_push_queue').update({state:'cancel_pending',updated_at:now.toISOString()}).eq('id',item.id);continue;
      }
      const {data:claimed}=await db.from('telfy_push_queue').update({state:'sending',attempts:item.attempts+1,updated_at:now.toISOString()}).eq('id',item.id).eq('state',item.state).eq('attempts',item.attempts).select('id').maybeSingle();
      if(!claimed) continue;
      let pushError='Esito push sconosciuto: verrà riprovato senza duplicare l’invio';
      try {
        const {data:fresh}=await db.from('telfy_calls').select('status,attempt,due_at').eq('id',call.id).eq('user_id',call.user_id).maybeSingle();
        if(!fresh || !telfyPushCallAvailable(fresh,item.attempt,now.getTime()) || fresh.status!==call.status || fresh.due_at!==call.due_at){await db.from('telfy_push_queue').update({state:'cancel_pending'}).eq('id',item.id);continue;}
        if(item.phase==='prealert'){await db.from('telfy_push_queue').update({state:'cancel_pending',updated_at:now.toISOString()}).eq('id',item.id);continue;}
        const callback=call.status==='missed';
        const prealert=!callback && call.lead_minutes>0;
        if(prealert && call.attempt===0 && new Date(item.scheduled_for).getTime()<Date.now()-30_000){await db.from('telfy_push_queue').update({state:'cancelled'}).eq('id',item.id);continue;}
        const sendAfter=new Date(item.scheduled_for).getTime()>Date.now()?item.scheduled_for:undefined;
        const leadIt=telfyLeadLabel(call.lead_minutes);
        const leadEn=telfyLeadLabel(call.lead_minutes,true);
        const {data:settings}=await db.from('telfy_settings').select('sound_enabled,vibration_enabled').eq('user_id',call.user_id).maybeSingle();
        const {data:devices}=await db.from('telfy_push_devices').select('subscription_id').eq('user_id',call.user_id);
        const res=await fetch('https://onesignal.com/api/v1/notifications',{method:'POST',headers:{Authorization:`Basic ${pushKey}`,'Content-Type':'application/json'},body:JSON.stringify({app_id:TELFY_ONESIGNAL_APP_ID,...telfyPushTarget(call.user_id,(devices??[]).map(d=>d.subscription_id)),headings:{it:'Mio Gemello · Telfy',en:'My Twin · Telfy'},contents:callback?telfyCallbackContents():prealert?{it:`Preavviso ${leadIt}. Chiamata virtuale: tocca per rispondere.`,en:`${leadEn} prealert. Virtual call: tap to answer.`}:{it:'Chiamata virtuale in arrivo. Tocca per rispondere.',en:'Incoming virtual call. Tap to answer.'},url:`https://gemellodigitale.io/home?tab=telfy&telfyCall=${call.id}`,data:{tab:'telfy',telfyCall:call.id,phase:item.phase,lead_minutes:call.lead_minutes,event_id:`${call.id}:${call.attempt}:${item.phase}`},send_after:sendAfter,priority:10,ttl:callback?86400:prealert?600:300,ios_sound:settings?.sound_enabled===false?'nil':'default',android_sound:settings?.sound_enabled===false?'nil':'default',android_vibration:settings?.vibration_enabled!==false,ios_badgeType:'Increase',ios_badgeCount:1,idempotency_key:item.id})});
        const result=await res.json();
        const failure=telfyPushFailure(res.status,typeof result.id==='string'&&result.id.length>0);
        if(failure) {
          pushError=failure;
          console.warn('Telfy push rejected',{queue:item.id,call:call.id,status:res.status,reason:res.ok?'no_recipients':'provider_rejected',target:devices?.length?'subscriptions':'external_user_ids'});
          throw new Error(`Push ${res.status}`);
        }
        const {data:saved}=await db.from('telfy_push_queue').update({state:'scheduled',message_id:result.id,updated_at:new Date().toISOString()}).eq('id',item.id).eq('state','sending').select('id').maybeSingle();
        if(!saved){const cancelled=await cancelTelfyPush(result.id,pushKey);await db.from('telfy_push_queue').update({message_id:result.id,state:cancelled?'cancelled':'cancel_pending'}).eq('id',item.id);continue;}
        await db.from('telfy_calls').update({push_id:item.id,push_sent_at:new Date().toISOString(),push_error:null}).eq('id',call.id).eq('attempt',item.attempt).in('status',['pending','snoozed','ringing','missed']);
        sent++;
      } catch { console.warn('Telfy push not accepted',{queue:item.id,call:call.id,reason:pushError});await db.from('telfy_push_queue').update({state:'failed',updated_at:new Date().toISOString()}).eq('id',item.id).eq('state','sending');await db.from('telfy_calls').update({push_error:pushError}).eq('id',call.id).eq('attempt',item.attempt); }
    }
    return json({sent,processed:queue?.length??0});
  } catch { return json({error:'Dispatch failed'},500); }
});