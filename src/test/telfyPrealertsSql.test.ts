// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const owner='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const reminder='00000000-0000-4000-8000-000000000003';
const clock='2026-10-23T00:00:00Z';
const sql=(name:string)=>readFileSync(new URL(`../../drizzle/migrations/${name}`,import.meta.url),'utf8');
function table(source:string,name:string){const statement=source.match(new RegExp(`CREATE TABLE public\\.${name} \\([\\s\\S]*?\\n\\);`))?.[0];if(!statement)throw new Error(name);return statement;}
type Row={id:string;lead_minutes:number;due_at:string;event_due_at:string;status:string;user_id:string};
async function enqueue(at=clock){await db.query('SELECT public.telfy_enqueue_at($1::timestamptz)',[at]);}
async function calls(){return (await db.query<Row>('SELECT * FROM public.telfy_calls ORDER BY lead_minutes DESC')).rows;}
describe('Telfy — preavvisi PostgreSQL applicati',()=>{
  beforeAll(async()=>{
    const base=sql('0007_create_telfy.sql');const push=sql('0010_telfy_ten_minute_prealerts.sql');
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      ${table(base,'telfy_settings')} ${table(base,'telfy_jokes')} ${table(base,'telfy_calls')} ${table(push,'telfy_push_queue')}
      CREATE TABLE public.reminders(id uuid PRIMARY KEY,user_id uuid,title text,description text,remind_at timestamptz,recurrence_type text DEFAULT 'once',recurrence_days integer[],is_active boolean DEFAULT true,is_deleted boolean DEFAULT false,last_triggered_at timestamptz);
      ${push.slice(push.indexOf('CREATE FUNCTION public.telfy_invalidate_push()'),push.indexOf('CREATE FUNCTION public.telfy_enqueue_at('))}
      ${sql('0018_telfy_three_event_prealert_calls.sql')}
      ${sql('0019_telfy_prealert_settings_alias.sql')} ${sql('0023_telfy_user_alert_preferences.sql')}
      DO $$ DECLARE definition text; BEGIN
        definition:=pg_get_functiondef('public.telfy_enqueue_at(timestamptz)'::regprocedure);
        definition:=replace(definition,'public.telfy_enqueue_at(_clock timestamp with time zone)','public.telfy_device_enqueue_at(_clock timestamp with time zone,_user uuid)');
        definition:=replace(definition,'SET status=''missed'' WHERE status','SET status=''missed'' WHERE user_id=_user AND status');
        EXECUTE definition;
      END $$;
      ${sql('0034_telfy_five_rings_retry_callback.sql')}`);
  },30000);
  beforeEach(async()=>{
    await db.exec('DELETE FROM public.telfy_push_queue; DELETE FROM public.telfy_calls; DELETE FROM public.reminders; DELETE FROM public.telfy_settings;');
    await db.query("INSERT INTO public.telfy_settings(user_id,timezone,reminders_enabled,alert_preferences) VALUES($1,'Europe/Rome',true,jsonb_set('{\"calendar\":[120,10],\"reminder\":[10,0],\"agenda\":[10,0],\"routine\":[10],\"alarm\":[0],\"timer\":[0],\"joke\":[0]}'::jsonb,'{reminder}','[60,20,10]'::jsonb))",[owner]);
    await db.query("INSERT INTO public.reminders(id,user_id,title,remind_at) VALUES($1,$2,'Evento prova','2026-10-24T00:10:00Z')",[reminder,owner]);
  });
  afterAll(()=>db.close());
  it.each([60,20,10])('crea un preavviso distinto esattamente %i minuti prima',async lead=>{
    await enqueue();const rows=await calls();const alert=rows.find(c=>c.lead_minutes===lead);
    expect(alert).toBeDefined();
    expect(new Date(alert?.event_due_at??'').getTime()-new Date(alert?.due_at??'').getTime()).toBe(lead*60000);
    expect(rows).toHaveLength(3);
  });
  it('ripetere il controllo non duplica i preavvisi',async()=>{
    await enqueue();await enqueue();expect(await calls()).toHaveLength(3);
  });
  it('non recupera preavvisi già trascorsi',async()=>{
    await enqueue('2026-10-23T23:00:00Z');expect((await calls()).map(c=>c.lead_minutes)).toEqual([60,20,10]);
  });
  it('registra la chiamata persa ad app chiusa senza consumare il prossimo avviso',async()=>{
    await enqueue();await enqueue('2026-10-23T23:10:15Z');
    expect((await calls()).find(c=>c.lead_minutes===60)?.status).toBe('snoozed');
    await enqueue('2026-10-23T23:20:30Z');
    const rows=await calls();expect(rows.find(c=>c.lead_minutes===60)?.status).toBe('missed');
    expect(rows.find(c=>c.lead_minutes===20)?.status).toBe('pending');
  });
  it('rispondere a un avviso non chiude gli altri due',async()=>{
    await enqueue('2100-01-01T00:00:00Z');
    await db.query("UPDATE public.reminders SET remind_at='2020-01-01T02:00:00Z' WHERE id=$1",[reminder]);
    await enqueue('2020-01-01T00:00:00Z');const alert=(await calls()).find(c=>c.lead_minutes===60);
    if(!alert)throw new Error('Prealert missing');
    await db.query('SELECT public.telfy_transition($1,$2,$3)',[owner,alert.id,'answer']);
    expect((await calls()).find(c=>c.lead_minutes===20)?.status).toBe('pending');
  });
  it.each(['edit','delete','disable'])('cancella gli avvisi futuri su %s dell’evento',async action=>{
    await db.query("UPDATE public.reminders SET remind_at=now()+interval '24 hours 10 minutes' WHERE id=$1",[reminder]);
    await enqueue(new Date().toISOString());
    const before=await calls();expect(before).toHaveLength(3);
    if(action==='delete')await db.query('DELETE FROM public.reminders WHERE id=$1',[reminder]);
    else if(action==='edit')await db.query("UPDATE public.reminders SET title='Nuovo titolo' WHERE id=$1",[reminder]);
    else await db.query('UPDATE public.reminders SET is_active=false WHERE id=$1',[reminder]);
    expect((await calls()).every(c=>c.status==='cancelled')).toBe(true);
  });
  it('le chiamate sono tutte dell’account titolare',async()=>{
    await db.query("INSERT INTO public.reminders(id,user_id,title,remind_at) VALUES(gen_random_uuid(),$1,'Altrui','2026-10-24T00:10:00Z')",[other]);
    await enqueue();expect((await calls()).every(c=>c.user_id===owner)).toBe(true);expect(await calls()).toHaveLength(3);
  });
  it('il cambio ora legale salta la ricorrenza inesistente',async()=>{
    await db.query("UPDATE public.reminders SET recurrence_type='daily',remind_at='2026-03-27T01:30:00Z' WHERE id=$1",[reminder]);
    await enqueue('2026-03-28T12:00:00Z');expect(await calls()).toHaveLength(0);
  });
  it('il cambio ora solare crea una sola ricorrenza e tre avvisi',async()=>{
    await db.query("UPDATE public.reminders SET recurrence_type='daily',remind_at='2026-10-22T00:30:00Z' WHERE id=$1",[reminder]);
    await enqueue('2026-10-24T01:20:00Z');await enqueue('2026-10-24T01:20:00Z');
    expect(await calls()).toHaveLength(3);
  });
  it('il generatore resta riservato al server',async()=>{
    expect((await db.query<{allowed:boolean}>("SELECT has_function_privilege('authenticated','public.telfy_enqueue_at(timestamptz)','EXECUTE') allowed")).rows[0]?.allowed).toBe(false);
  });
});