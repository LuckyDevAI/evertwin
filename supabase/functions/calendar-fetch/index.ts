import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { loadCalendarView } from '../_shared/telfy-calendar-feed.ts';
const schema = z.object({ connectionId: z.string().uuid().optional(), calendarUrl: z.string().max(4096).optional(), username: z.string().max(500).nullish(), password: z.string().max(1000).nullish() });
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type':'application/json' } });
Deno.serve(async req => {
  if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST')return json({error:'Metodo non consentito'},405);
  const url=Deno.env.get('SUPABASE_URL');const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key)return json({error:'Servizio non disponibile'},503);
  const db=createClient(url,key);const token=req.headers.get('Authorization')?.replace(/^Bearer /,'');
  if(!token)return json({error:'Accesso richiesto'},401);
  const {data:{user},error:authError}=await db.auth.getUser(token);
  if(authError||!user)return json({error:'Accesso richiesto'},401);
  try{
    const parsed=schema.safeParse(await req.json());if(!parsed.success)return json({error:'Richiesta non valida'},400);
    const body=parsed.data;
    let connection={calendar_url:body.calendarUrl??'',username:body.username,password:body.password,is_active:false};
    if(body.connectionId){
      const {data,error}=await db.from('calendar_connections').select('*').eq('id',body.connectionId).eq('user_id',user.id).single();
      if(error||!data)return json({error:'Connessione non trovata'},404);
      connection=data;
    }
    if(!connection.calendar_url)return json({error:'URL calendario mancante'},400);
    const {data:settings}=await db.from('telfy_settings').select('timezone,reminders_enabled').eq('user_id',user.id).maybeSingle();
    const {events,alertEvents}=await loadCalendarView(connection,Deno.env.get('CALENDAR_CRYPTO_KEY')??'',settings?.timezone??'Europe/Rome',new Date(),!!body.connectionId);
    if(body.connectionId && settings?.reminders_enabled && connection.is_active){
      const {error}=await db.rpc('telfy_reconcile_calendar',{_user_id:user.id,_connection_id:body.connectionId,_events:alertEvents.filter(e=>!e.allDay).map(e=>({source_id:`${body.connectionId}:${e.source_id}`,due_at:e.dtstart,message:`Mio Calendario: ${e.summary}${e.description?`. ${e.description}`:''}${e.location?`. ${e.location}`:''}`}))});
      if(error)throw error;
    }else if(body.connectionId){await db.from('calendar_connections').update({last_synced_at:new Date().toISOString()}).eq('id',body.connectionId).eq('user_id',user.id);}
    return json({events,total:events.length});
  }catch{return json({error:'Sincronizzazione non riuscita: verifica il collegamento e riprova'},502);}
});