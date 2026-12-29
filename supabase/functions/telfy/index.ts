import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { cancelTelfyPush, TELFY_ONESIGNAL_APP_ID } from '../_shared/telfy-push.ts';
import { validTelfySnooze } from '../_shared/telfy-snooze.ts';
import { normalizeTelfyText, validTelfyText, telfySourceHash } from '../_shared/telfy-catalog.ts';

const schema = z.object({ action: z.enum(['test','answer','snooze','complete','miss','cancel','add_joke','register_device','schedule']), subscriptionId:z.string().regex(/^[A-Za-z0-9-]{8,100}$/).optional(), platform:z.enum(['ios','android']).optional(), id: z.string().uuid().optional(), minutes:z.number().int().refine(validTelfySnooze,'Tempo non valido').optional(), leadMinutes:z.union([z.literal(10),z.literal(120),z.literal(1440)]).optional(), text: z.string().trim().refine(validTelfyText,'Massimo 190 parole').optional(), kind: z.enum(['barzelletta','battuta','freddura']).optional(), source: z.string().trim().max(300).optional(), language: z.string().regex(/^[a-z]{2}(-[a-z]{2})?$/).optional() });
const json = (data: unknown, status=200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type':'application/json' } });
Deno.serve(async req => {
  if (req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if (req.method!=='POST') return json({error:'Metodo non consentito'},405);
  const url=Deno.env.get('SUPABASE_URL'); const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json({error:'Servizio non disponibile'},503);
  const admin=createClient(url,key);
  const cancelPendingPushes=async(callId:string,userId:string)=>{
    const pushKey=Deno.env.get('ONESIGNAL_REST_API_KEY');if(!pushKey)return;
    const {data:queue}=await admin.from('telfy_push_queue').select('id,message_id').eq('call_id',callId).eq('user_id',userId).eq('state','cancel_pending');
    for(const item of queue??[])if(!item.message_id || await cancelTelfyPush(item.message_id,pushKey))await admin.from('telfy_push_queue').update({state:'cancelled',updated_at:new Date().toISOString()}).eq('id',item.id).eq('state','cancel_pending');
  };
  const token=req.headers.get('Authorization')?.replace(/^Bearer /,'');
  if (!token) return json({error:'Accesso richiesto'},401);
  const {data:{user},error:authError}=await admin.auth.getUser(token);
  if (authError || !user) return json({error:'Accesso richiesto'},401);
  try {
    const parsed=schema.safeParse(await req.json());
    if (!parsed.success) return json({error:'Richiesta non valida'},400);
    const body=parsed.data;
    if (body.action==='schedule') {
      const {data,error}=await admin.rpc('telfy_device_schedule',{_user:user.id});
      if(error) throw error;
      return json({calls:data??[]});
    }
    if (body.action==='add_joke') {
      const {data:roles,error}=await admin.from('user_roles').select('role').eq('user_id',user.id).eq('role','admin');
      if(error || !roles?.length) return json({error:'Solo amministratori'},403);
      if(!body.text) return json({error:'Testo richiesto'},400);
       const text=normalizeTelfyText(body.text); const hash=await telfySourceHash(text);
       const {error:insertError}=await admin.from('telfy_jokes').upsert({text,kind:body.kind??'battuta',source:body.source||'Contenuto originale',language:body.language??'it',source_hash:hash,origin:body.source?'authorized':'original',permission_note:body.source||null},{onConflict:'source_hash',ignoreDuplicates:true});
      if(insertError) throw insertError;
      return json({success:true});
    }
    if(body.action==='register_device') {
      if(!body.subscriptionId || !body.platform) return json({error:'Dispositivo non valido'},400);
      const pushKey=Deno.env.get('ONESIGNAL_REST_API_KEY');
      if(!pushKey) return json({error:'Servizio push non disponibile'},503);
      const res=await fetch(`https://onesignal.com/api/v1/players/${body.subscriptionId}?app_id=${TELFY_ONESIGNAL_APP_ID}`,{headers:{Authorization:`Basic ${pushKey}`}});
      if(!res.ok) return json({registered:false,reason:'unknown_device'});
      const player=await res.json();
      const enabled=typeof player.notification_types!=='number' || player.notification_types>0;
      const tokenPresent=typeof player.identifier==='string' && player.identifier.length>0;
      // A subscription belongs to exactly one account: the latest signed-in user on that phone.
      const {data:existing}=await admin.from('telfy_push_devices').select('user_id').eq('subscription_id',body.subscriptionId).maybeSingle();
      if(existing && existing.user_id!==user.id) return json({registered:false,reason:'device_owned_by_other_account'},409);
      const {error}=await admin.from('telfy_push_devices').upsert({subscription_id:body.subscriptionId,user_id:user.id,platform:body.platform,updated_at:new Date().toISOString()},{onConflict:'subscription_id'});
      if(error) throw error;
      return json({registered:true,enabled,tokenPresent});
    }
    if(body.action==='test') {
      const {count}=await admin.from('telfy_calls').select('id',{count:'exact',head:true}).eq('user_id',user.id).eq('kind','test').gte('created_at',new Date(Date.now()-3600_000).toISOString());
      if((count??0)>=20) return json({error:'Troppe prove: riprova tra un’ora'},429);
      const lead=body.leadMinutes??0;
      const {data,error}=await admin.from('telfy_calls').insert({user_id:user.id,kind:'test',occurrence_key:`test:${crypto.randomUUID()}`,due_at:new Date().toISOString(),event_due_at:new Date(Date.now()+lead*60_000).toISOString(),lead_minutes:lead,message:lead?`Preavviso di prova: evento tra ${lead===1440?'24 ore':lead===120?'2 ore':'10 minuti'}.`:null,status:'ringing'}).select().single();
      if(error) throw error;
      return json({call:data});
    }
    if(!body.id) return json({error:'Chiamata richiesta'},400);
    // Every lookup and transition is scoped to the authenticated account.
    const {data:call,error:callError}=await admin.from('telfy_calls').select('*').eq('id',body.id).eq('user_id',user.id).single();
    if(callError || !call) return json({error:'Chiamata non disponibile'},404);
    // Idempotent hang up: a call already closed or answered on another device needs no further action.
    if(body.action==='cancel' && ['cancelled','completed','answered'].includes(call.status)) return json({call});
    if(body.action==='cancel'){
      const {data,error}=await admin.from('telfy_calls').update({status:'cancelled'}).eq('id',call.id).eq('user_id',user.id).in('status',['pending','ringing','snoozed','missed']).select().maybeSingle();
      if(error||!data)return json({error:'Chiamata non disponibile'},409);await cancelPendingPushes(call.id,user.id);return json({call:data});
    }
    // Idempotent answer: a second tap, push re-open or another device must not fail an already-answered call.
    if(body.action==='answer' && call.status==='answered') return json({call});
    // Idempotent close: a repeated tap or another device must not fail a call already in its final state.
    if(body.action==='complete' && ['completed','cancelled'].includes(call.status)) return json({call});
    if(body.action==='snooze' && body.minutes===undefined && call.status==='snoozed' && new Date(call.due_at).getTime()>Date.now()) return json({call});
    if(body.action==='miss' && (['missed','answered','completed','cancelled'].includes(call.status) || (call.status==='snoozed' && new Date(call.due_at).getTime()>Date.now()))) return json({call});
    if(body.action==='answer' && (!['pending','ringing','snoozed','missed'].includes(call.status) || new Date(call.due_at).getTime()>Date.now())) return json({error:'Chiamata non disponibile'},409);
    if(body.action==='answer' && call.kind!=='reminder' && !call.message) {
      const {data:settings}=await admin.from('telfy_settings').select('timezone').eq('user_id',user.id).maybeSingle();
      const {data:profile}=await admin.from('profiles').select('language').eq('user_id',user.id).maybeSingle();
      const timezone=settings?.timezone??'Europe/Rome';
      const occurrenceDate=call.occurrence_key.match(/^joke:(\d{4}-\d{2}-\d{2})$/)?.[1];
      const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(call.attempt>0?call.created_at:call.due_at));
      const part=(type:string)=>parts.find(p=>p.type===type)?.value??'';
      const date=occurrenceDate??`${part('year')}-${part('month')}-${part('day')}`;
      const {data:joke,error:jokeError}=await admin.rpc('telfy_daily_joke',{_user_id:user.id,_date:date,_language:profile?.language??'it'});
      if(jokeError) throw jokeError;
      if(!joke?.id) return json({error:'Archivio momentaneamente vuoto'},409);
      const greeting=(profile?.language??'it').startsWith('en')?'Hi! It’s your digital twin. Here’s today’s joke. ':'Ciao! Sono il tuo gemello. Ecco la battuta del giorno. ';
      const {error}=await admin.from('telfy_calls').update({joke_id:joke.id,message:greeting+joke.text}).eq('id',call.id).eq('user_id',user.id);
      if(error) throw error;
    }
    const {data,error}=await admin.rpc('telfy_transition',{_user_id:user.id,_id:body.id,_action:body.action,...(body.action==='snooze'&&body.minutes!==undefined?{_minutes:body.minutes}:{})});
    if(error) return json({error:'La chiamata è già stata gestita o non è ancora disponibile'},409);
    await cancelPendingPushes(call.id,user.id);
    return json({call:data});
  } catch { return json({error:'Telfy non disponibile. Riprova.'},500); }
});