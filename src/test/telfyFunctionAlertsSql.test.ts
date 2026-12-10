// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
const db=new PGlite();
const owner='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const source='00000000-0000-4000-8000-000000000003';
const sql=(name:string)=>readFileSync(new URL(`../../drizzle/migrations/${name}`,import.meta.url),'utf8');
function table(source:string,name:string){const match=source.match(new RegExp(`CREATE TABLE public\\.${name} \\([\\s\\S]*?\\n\\);`))?.[0];if(!match)throw new Error(name);return match;}
const base=sql('0007_create_telfy.sql'), push=sql('0010_telfy_ten_minute_prealerts.sql');
async function enqueue(clock='2026-10-24T00:00:00Z'){await db.query('SELECT telfy_enqueue_functions_at($1)',[clock]);await db.query('SELECT telfy_enqueue_at($1)',[clock]);}
type Call={id:string;message:string;status:string;lead_minutes:number;due_at:string;event_due_at:string;user_id:string};
async function calls(){return(await db.query<Call>('SELECT * FROM telfy_calls ORDER BY lead_minutes DESC')).rows;}
describe('Telfy — avvisi dalle funzioni',()=>{
  beforeAll(async()=>{
    await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${owner}'::uuid $$;
    ${table(base,'telfy_settings')} ${table(base,'telfy_jokes')} ${table(base,'telfy_calls')} ${table(push,'telfy_push_queue')}
    CREATE TABLE reminders(id uuid,user_id uuid,title text,description text,remind_at timestamptz,recurrence_type text,recurrence_days integer[],is_active boolean,is_deleted boolean);
    CREATE TABLE todos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,title text,done boolean DEFAULT false,is_deleted boolean DEFAULT false);
    CREATE TABLE alarms(id uuid PRIMARY KEY,user_id uuid,title text,alarm_time time,days_of_week integer[],is_active boolean DEFAULT true,is_deleted boolean DEFAULT false);
    CREATE TABLE routines(id uuid PRIMARY KEY,user_id uuid,title text,description text,trigger_time time,days_of_week integer[],steps jsonb DEFAULT '[]',is_active boolean DEFAULT true,is_deleted boolean DEFAULT false);
    CREATE TABLE calendar_connections(id uuid PRIMARY KEY,user_id uuid,calendar_url text,username text,password text,is_active boolean DEFAULT true,last_synced_at timestamptz);
    CREATE TABLE profiles(user_id uuid UNIQUE);
    INSERT INTO profiles(user_id) VALUES('${owner}'),('${other}');
    CREATE FUNCTION telfy_wake_dispatch() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF TG_OP='DELETE' THEN RETURN OLD;END IF;RETURN NEW;END $$;
    ${push.slice(push.indexOf('CREATE FUNCTION public.telfy_invalidate_push()'),push.indexOf('CREATE FUNCTION public.telfy_enqueue_at('))}
    ${sql('0018_telfy_three_event_prealert_calls.sql')} ${sql('0019_telfy_prealert_settings_alias.sql')}
    ${sql('0020_telfy_function_alerts.sql')} ${sql('0021_telfy_full_content_and_account_cleanup.sql')} ${sql('0022_telfy_preserve_absolute_reminder_instants.sql')} ${sql('0023_telfy_user_alert_preferences.sql')} ${sql('0033_telfy_device_24h_schedule.sql')} ${sql('0034_telfy_five_rings_retry_callback.sql')} ${sql('0035_telfy_callback_wake.sql')}`);
  },30000);
  beforeEach(async()=>{await db.exec('DELETE FROM telfy_push_queue;DELETE FROM telfy_calls;DELETE FROM telfy_function_events;DELETE FROM calendar_connections;DELETE FROM reminders;DELETE FROM todos;DELETE FROM alarms;DELETE FROM routines;DELETE FROM telfy_settings;');await db.query('INSERT INTO profiles(user_id) VALUES($1),($2) ON CONFLICT DO NOTHING',[owner,other]);await db.query("INSERT INTO telfy_settings(user_id,reminders_enabled,timezone) VALUES($1,true,'Europe/Rome')",[owner]);});
  afterAll(()=>db.close());

  async function prefs(category:string,offsets:number[]){await db.query("UPDATE telfy_settings SET alert_preferences=jsonb_set(alert_preferences,ARRAY[$1],$2::jsonb) WHERE user_id=$3",[category,JSON.stringify(offsets),owner]);}
  it('device snapshot contains the next 24 hours, not later calls',async()=>{
    await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Entro 24 ore',now()+interval '23 hours'),($1,'Oltre 24 ore',now()+interval '26 hours')",[owner]);
    const rows=(await db.query<Call>('SELECT * FROM telfy_device_schedule($1)',[owner])).rows;
    expect(rows).toHaveLength(2);
    expect(rows.every(c=>c.message.includes('Entro 24 ore'))).toBe(true);
  });
  it('prepares a 24-hour calendar prealert for an event 47 hours away',async()=>{
    await prefs('calendar',[1440]);
    await db.query('INSERT INTO calendar_connections(id,user_id) VALUES($1,$2)',[source,owner]);
    await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,connection_id,due_at,message) VALUES($1,'calendar','future',$2,now()+interval '47 hours','Evento futuro')",[owner,source]);
    const rows=(await db.query<Call>('SELECT * FROM telfy_device_schedule($1)',[owner])).rows;
    expect(rows).toHaveLength(1);expect(rows[0]?.lead_minutes).toBe(1440);
  });
  it('device preparation neither creates nor expires another account’s calls',async()=>{
    await db.query('INSERT INTO telfy_settings(user_id,reminders_enabled) VALUES($1,true)',[other]);
    await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Privato',now()+interval '1 hour')",[other]);
    await db.query("INSERT INTO telfy_calls(user_id,kind,occurrence_key,due_at,status) VALUES($1,'test','untouched',now()-interval '1 day','pending')",[other]);
    await db.query('SELECT * FROM telfy_device_schedule($1)',[owner]);
    const rows=await calls();expect(rows).toHaveLength(1);expect(rows[0]?.status).toBe('pending');expect(rows[0]?.user_id).toBe(other);
  });
  it('device snapshot is server-only and repeated requests do not duplicate calls',async()=>{
    await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Prova',now()+interval '1 hour')",[owner]);
    await db.query('SELECT * FROM telfy_device_schedule($1)',[owner]);await db.query('SELECT * FROM telfy_device_schedule($1)',[owner]);
    expect(await calls()).toHaveLength(2);
    expect((await db.query<{allowed:boolean}>("SELECT has_function_privilege('authenticated','telfy_device_schedule(uuid)','EXECUTE') allowed")).rows[0]?.allowed).toBe(false);
  });
  async function calendar(){await db.query('INSERT INTO calendar_connections(id,user_id) VALUES($1,$2)',[source,owner]);await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,connection_id,due_at,message) VALUES($1,'calendar','calendar:custom',$2,'2026-10-25T00:10:00Z','Riunione')",[owner,source]);}
  it('Calendario crea massimo tre avvisi totali senza chiamata finale nascosta',async()=>{await calendar();await prefs('calendar',[1440,120,10]);await enqueue();await enqueue();expect((await calls()).map(c=>c.lead_minutes)).toEqual([1440,120,10]);});
  it('scegliere l’ora esatta la include nei tre avvisi, non la aggiunge',async()=>{await calendar();await prefs('calendar',[1440,20,0]);await enqueue();const rows=await calls();expect(rows.map(c=>c.lead_minutes)).toEqual([1440,20,0]);for(const c of rows)expect(new Date(c.event_due_at).getTime()-new Date(c.due_at).getTime()).toBe(c.lead_minutes*60000);});
  it('nessuno nel Calendario non crea neppure una chiamata finale',async()=>{await calendar();await prefs('calendar',[]);await enqueue();expect(await calls()).toHaveLength(0);});
  it.each(['calendar','reminder','agenda','routine','alarm','timer','joke'])('rifiuta quattro avvisi anche nel database: %s',async category=>{await expect(prefs(category,[0,10,20,30])).rejects.toThrow();});
  it.each([{offsets:[-10]},{offsets:[15]},{offsets:[1450]},{offsets:[10,10]}])('rifiuta offset non ammessi: $offsets',async ({offsets})=>{await expect(prefs('calendar',offsets)).rejects.toThrow();});
  it.each(['reminder','agenda','routine','alarm','timer','joke'])('24 ore sono riservate al Calendario, non %s',async category=>{await expect(prefs(category,[1440])).rejects.toThrow();});
  it.each(['reminder','agenda','routine','alarm','timer','joke'])('nessuno disattiva la categoria %s',async category=>{await prefs(category,[]);await db.query("SELECT telfy_insert_alerts($1,$2,'reminder','Prova','2026-10-25T00:10:00Z','2026-10-24T00:00:00Z',telfy_alert_offsets(alert_preferences,$3),timezone) FROM telfy_settings WHERE user_id=$1",[owner,category+':custom',category]);expect(await calls()).toHaveLength(0);});
  it('le impostazioni sono indipendenti tra account e categorie',async()=>{await db.query("INSERT INTO telfy_settings(user_id,reminders_enabled) VALUES($1,true)",[other]);await prefs('routine',[20]);const rows=(await db.query<{user_id:string;alert_preferences:{routine:number[];calendar:number[]}}>('SELECT user_id,alert_preferences FROM telfy_settings')).rows;expect(rows.find(r=>r.user_id===owner)?.alert_preferences.routine).toEqual([20]);expect(rows.find(r=>r.user_id===other)?.alert_preferences.routine).toEqual([10]);expect(rows.find(r=>r.user_id===owner)?.alert_preferences.calendar).toEqual([120,10]);});
  it('cambiare preferenze cancella anche avvisi già dovuti e le push',async()=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Prova',now())",[owner]);await enqueue(new Date().toISOString());const first=(await calls())[0];if(!first)throw new Error('Missing call');await db.query("INSERT INTO telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for) VALUES($1,$2,0,'call',now())",[first.id,owner]);await prefs('agenda',[]);expect((await calls())[0]?.status).toBe('cancelled');expect((await db.query<{state:string}>('SELECT state FROM telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');});
  it('preferenze timer rispettano tre orari senza fan-out generico',async()=>{await prefs('timer',[60,20,0]);await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,due_at,message) VALUES($1,'timer','custom','2026-10-24T02:00:00Z','Timer')",[owner]);await enqueue();await enqueue();expect((await calls()).map(c=>c.lead_minutes)).toEqual([60,20,0]);});
  it('Agenda senza data non provoca una chiamata',async()=>{await db.query("INSERT INTO todos(user_id,title) VALUES($1,'Non programmato')",[owner]);await enqueue();expect(await calls()).toHaveLength(0);});
  it('Agenda programmata genera contenuto e due avvisi scelti',async()=>{await db.query("INSERT INTO todos(id,user_id,title,remind_at) VALUES($1,$2,'Portare i documenti','2026-10-25T00:10:00Z')",[source,owner]);await enqueue();expect(await calls()).toHaveLength(2);expect((await calls()).find(c=>c.lead_minutes===0)?.message).toContain('Portare i documenti');});
  it.each([10])('il preavviso è esattamente %i minuti prima',async lead=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Appuntamento','2026-10-25T00:10:00Z')",[owner]);await enqueue();const row=(await calls()).find(c=>c.lead_minutes===lead);expect(new Date(row?.event_due_at??'').getTime()-new Date(row?.due_at??'').getTime()).toBe(lead*60000);});
  it('completare Agenda annulla gli avvisi e la coda push',async()=>{await db.query("INSERT INTO todos(id,user_id,title,remind_at) VALUES($1,$2,'Prova',now()+interval '1 hour')",[source,owner]);await enqueue(new Date().toISOString());const first=(await calls())[0];if(!first)throw new Error('Missing call');await db.query("INSERT INTO telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for) VALUES($1,$2,0,'call',now())",[first.id,owner]);await db.query('UPDATE todos SET done=true WHERE id=$1',[source]);expect((await calls()).every(c=>c.status==='cancelled')).toBe(true);expect((await db.query<{state:string}>('SELECT state FROM telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');});
  it('Routine legge titolo, descrizione e tutti i passaggi',async()=>{await db.query(`INSERT INTO routines(id,user_id,title,description,trigger_time,days_of_week,steps) VALUES($1,$2,'Mattina','Preparazione','08:00',ARRAY[6],'[{"title":"Aprire le finestre"},{"title":"Preparare la borsa"}]')`,[source,owner]);await enqueue();expect((await calls()).find(c=>c.lead_minutes===10)?.message).toContain('Routine: Mattina. Preparazione. Aprire le finestre. Preparare la borsa');});
  it('Sveglie rispettano il giorno e l’ora del dispositivo',async()=>{await db.query("INSERT INTO alarms(id,user_id,title,alarm_time,days_of_week) VALUES($1,$2,'Sveglia prova','08:00',ARRAY[6])",[source,owner]);await enqueue();expect(new Date((await calls()).find(c=>c.lead_minutes===0)?.due_at??'').toISOString()).toBe('2026-10-24T06:00:00.000Z');});
  it('Routine senza ora non viene attivata',async()=>{await db.query("INSERT INTO routines(id,user_id,title,days_of_week) VALUES($1,$2,'Manuale',ARRAY[6])",[source,owner]);await enqueue();expect(await calls()).toHaveLength(0);});
  it('Timer breve non inventa preavvisi già passati',async()=>{await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,due_at,message) VALUES($1,'timer','timer:short','2026-10-24T00:01:00Z','Timer terminato')",[owner]);await enqueue();expect(await calls()).toHaveLength(1);});
  it('Timer in pausa cancella la chiamata',async()=>{await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,due_at,message) VALUES($1,'timer','timer:pause',now()+interval '1 hour','Timer terminato')",[owner]);await enqueue(new Date().toISOString());await db.query("UPDATE telfy_function_events SET active=false WHERE source_id='timer:pause'");expect((await calls()).every(c=>c.status==='cancelled')).toBe(true);});
  it('le funzioni non leggono eventi di altri account',async()=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Privato','2026-10-24T01:00:00Z')",[other]);await enqueue();expect(await calls()).toHaveLength(0);});
  it('controlli ripetuti non duplicano chiamate',async()=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Prova','2026-10-25T00:10:00Z')",[owner]);await enqueue();await enqueue();expect(await calls()).toHaveLength(2);});
  it('avvisi spenti non generano chiamate',async()=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Prova','2026-10-24T01:00:00Z')",[owner]);await db.query('UPDATE telfy_settings SET reminders_enabled=false');await enqueue();expect(await calls()).toHaveLength(0);});
  it('sincronizzare Calendario due volte non duplica e rimuovere un evento annulla le chiamate',async()=>{await db.query("INSERT INTO calendar_connections(id,user_id,calendar_url) VALUES($1,$2,'https://calendar.example/feed')",[source,owner]);const events=JSON.stringify([{source_id:'uid:occurrence',due_at:new Date(Date.now()+3600000).toISOString(),message:'Mio Calendario: riunione'}]);await db.query('SELECT telfy_reconcile_calendar($1,$2,$3::jsonb)',[owner,source,events]);await enqueue(new Date().toISOString());await db.query('SELECT telfy_reconcile_calendar($1,$2,$3::jsonb)',[owner,source,events]);expect((await db.query('SELECT * FROM telfy_function_events')).rows).toHaveLength(1);await db.query("SELECT telfy_reconcile_calendar($1,$2,'[]'::jsonb)",[owner,source]);expect((await calls()).every(c=>c.status==='cancelled')).toBe(true);});
  it('non può sincronizzare il Calendario di un altro account',async()=>{await db.query("INSERT INTO calendar_connections(id,user_id) VALUES($1,$2)",[source,other]);await expect(db.query("SELECT telfy_reconcile_calendar($1,$2,'[]'::jsonb)",[owner,source])).rejects.toThrow('Connection unavailable');});
  it('funzioni di sincronizzazione e generazione sono riservate al server',async()=>{expect((await db.query<{allowed:boolean}>("SELECT has_function_privilege('authenticated','telfy_reconcile_calendar(uuid,uuid,jsonb)','EXECUTE') allowed")).rows[0]?.allowed).toBe(false);});
  it('spegnere Telfy annulla anche un avviso già dovuto',async()=>{await db.query("INSERT INTO todos(user_id,title,remind_at) VALUES($1,'Prova',now())",[owner]);await enqueue(new Date().toISOString());expect(await calls()).toHaveLength(1);await db.query('UPDATE telfy_settings SET reminders_enabled=false');expect((await calls())[0]?.status).toBe('cancelled');});
  it('legge un promemoria completo oltre 190 parole e 1000 caratteri',async()=>{const text=Array(420).fill('documenti').join(' ');await db.query("INSERT INTO reminders(id,user_id,title,description,remind_at,recurrence_type,is_active,is_deleted) VALUES($1,$2,'Completo',$3,'2026-10-25T00:10:00Z','once',true,false)",[source,owner,text]);await enqueue();const rows=await calls();expect(rows).toHaveLength(2);expect(rows.find(c=>c.lead_minutes===0)?.message).toBe('Promemoria: Completo. '+text);expect(rows.find(c=>c.lead_minutes===10)?.message.endsWith(text)).toBe(true);});
  it('eliminare il profilo elimina gli eventi delle funzioni',async()=>{await db.query("INSERT INTO telfy_function_events(user_id,source,source_id,due_at,message) VALUES($1,'timer','cleanup',now(),'Timer')",[owner]);await db.query('DELETE FROM profiles WHERE user_id=$1',[owner]);expect((await db.query('SELECT * FROM telfy_function_events')).rows).toHaveLength(0);});
  it('spostare un evento calendario annulla la vecchia chiamata e genera la nuova',async()=>{await db.query("INSERT INTO calendar_connections(id,user_id) VALUES($1,$2)",[source,owner]);const first=new Date(Date.now()+7200000).toISOString();const second=new Date(Date.now()+10800000).toISOString();const events=(date:string)=>JSON.stringify([{source_id:'stable-occurrence',due_at:date,message:'Riunione'}]);await db.query('SELECT telfy_reconcile_calendar($1,$2,$3::jsonb)',[owner,source,events(first)]);await enqueue(new Date().toISOString());await db.query('SELECT telfy_reconcile_calendar($1,$2,$3::jsonb)',[owner,source,events(second)]);expect((await calls()).every(c=>c.status==='cancelled')).toBe(true);await enqueue(new Date().toISOString());expect((await calls()).find(c=>c.status==='pending'&&c.lead_minutes===10)?.event_due_at).toEqual(new Date(second));});
});