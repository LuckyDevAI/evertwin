// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const owner = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const callId = '00000000-0000-4000-8000-000000000003';
const sqlFile = (name: string) => readFileSync(new URL(`../../drizzle/migrations/${name}`, import.meta.url), 'utf8');
const base = sqlFile('0007_create_telfy.sql');
const push = sqlFile('0010_telfy_ten_minute_prealerts.sql');
function table(sql: string, name: string) {
  const statement = sql.match(new RegExp(`CREATE TABLE public\\.${name} \\([\\s\\S]*?\\n\\);`))?.[0];
  if (!statement) throw new Error(`Missing migration table: ${name}`);
  return statement;
}
type Call = { id: string; status: string; attempt: number; message: string; joke_id: number; delay: number };
const db = new PGlite();

async function transition(action: string, userId = owner, minutes: number | null = null) {
  const result = await db.query<Call>(
    `SELECT c.*, extract(epoch FROM c.due_at-now())::float8 AS delay
     FROM public.telfy_transition($1::uuid,$2::uuid,$3,$4) c`, [userId, callId, action, minutes],
  );
  const call = result.rows[0];
  if (!call) throw new Error('Missing call');
  return call;
}

describe('Telfy — transizioni PostgreSQL reali', () => {
  beforeAll(async () => {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      ${table(base, 'telfy_jokes')}
      ${table(base, 'telfy_calls')}
      ${table(push, 'telfy_push_queue')}
      ${push.slice(push.indexOf('CREATE FUNCTION public.telfy_invalidate_push()'), push.indexOf('CREATE FUNCTION public.telfy_invalidate_schedule()'))}
      ${sqlFile('0034_telfy_five_rings_retry_callback.sql').split('DO $$ DECLARE signature')[0]}
      ${sqlFile('0038_telfy_preserve_missed_callback.sql')}
      ${sqlFile('0045_telfy_ten_rings.sql')}
      ${sqlFile('0051_telfy_choose_callback_delay.sql')}
      INSERT INTO public.telfy_jokes(text,source_hash) VALUES ('Battuta di prova','test');`);
  }, 30000);
  beforeEach(async () => {
    await db.exec('DELETE FROM public.telfy_push_queue; DELETE FROM public.telfy_calls;');
    await db.query(`INSERT INTO public.telfy_calls(id,user_id,occurrence_key,kind,message,joke_id,due_at,status)
      VALUES ($1,$2,'test:repeat','test','Stesso messaggio',1,now()-interval '1 second','ringing')`, [callId, owner]);
  });
  afterAll(async () => { await db.close(); });

  it('rinvia la stessa chiamata di altri 10 minuti ogni volta che torna in arrivo', async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (attempt > 1) await db.exec(`UPDATE public.telfy_calls SET due_at=now()-interval '1 second' WHERE id='${callId}';`);
      const call = await transition('snooze');
      expect(call.id).toBe(callId);
      expect(call.status).toBe('snoozed');
      expect(call.attempt).toBe(attempt);
      expect(call.delay).toBe(10 * 60);
      expect(call.message).toBe('Stesso messaggio');
      expect(call.joke_id).toBe(1);
    }
  });

  it.each([10, 20, 30, 40, 50, 60, 180, 360, 720])('richiama dopo i %s minuti scelti', async minutes => {
    const call = await transition('snooze', owner, minutes);
    expect(call.status).toBe('snoozed');
    expect(call.delay).toBe(minutes * 60);
  });

  it('la scelta vale anche se nel frattempo è partita la riprova automatica', async () => {
    await transition('miss');
    expect((await transition('snooze', owner, 180)).delay).toBe(180 * 60);
  });

  it.each([0, 5, 15, 1440])('rifiuta un rinvio di %s minuti non previsto', async minutes => {
    await expect(transition('snooze', owner, minutes)).rejects.toThrow('Invalid delay');
  });

  it('una chiamata chiusa definitivamente non si può più rinviare', async () => {
    await db.exec("UPDATE public.telfy_calls SET status='cancelled'");
    await expect(transition('snooze', owner, 10)).rejects.toThrow('Call unavailable');
    await db.exec("SELECT public.telfy_expire_calls(now()+interval '1 day')");
    expect((await db.query<{status:string}>('SELECT status FROM public.telfy_calls')).rows[0]?.status).toBe('cancelled');
  });

  it('rifiuta un ulteriore rinvio prima dei 10 minuti', async () => {
    await transition('snooze');
    await expect(transition('snooze')).rejects.toThrow('Call unavailable');
    expect((await db.query<{attempt:number}>('SELECT attempt FROM public.telfy_calls')).rows[0]?.attempt).toBe(1);
  });

  it('non permette di rispondere prima del nuovo orario', async () => {
    await transition('snooze');
    await expect(transition('answer')).rejects.toThrow('Call unavailable');
  });

  it.each(['pending', 'ringing', 'snoozed'])('riprova una chiamata %s alla prima mancata risposta', async status => {
    await db.query('UPDATE public.telfy_calls SET status=$1', [status]);
    const retry=await transition('miss');
    expect(retry.status).toBe('snoozed');expect(retry.attempt).toBe(1);expect(retry.delay).toBe(600);
  });

  it('dopo due mancate risposte chiude i tentativi e prepara una sola notifica', async () => {
    await transition('miss');
    await db.exec(`UPDATE public.telfy_calls SET due_at=now()-interval '1 second' WHERE id='${callId}';`);
    const final=await transition('miss');expect(final.status).toBe('missed');expect(final.attempt).toBe(2);
    await expect(transition('miss')).rejects.toThrow('Call unavailable');
    expect((await db.query("SELECT * FROM public.telfy_push_queue WHERE state='pending'")).rows).toHaveLength(1);
    await db.exec(`UPDATE public.telfy_calls SET push_error='Delivery delayed' WHERE id='${callId}';`);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('pending');
  });
  it('ad app chiusa riprova dopo 30 secondi e dieci minuti, poi lascia la notifica', async () => {
    const due=new Date('2026-12-10T10:00:00Z');
    await db.query('UPDATE public.telfy_calls SET due_at=$1',[due.toISOString()]);
    await db.query('SELECT public.telfy_expire_calls($1,$2)',[new Date(due.getTime()+29000).toISOString(),owner]);
    expect((await db.query<{attempt:number}>('SELECT attempt FROM public.telfy_calls')).rows[0]?.attempt).toBe(0);
    await db.query('SELECT public.telfy_expire_calls($1,$2)',[new Date(due.getTime()+30000).toISOString(),owner]);
    const retry=(await db.query<{status:string;due_at:string;attempt:number}>('SELECT * FROM public.telfy_calls')).rows[0];
    expect(retry?.status).toBe('snoozed');expect(retry?.attempt).toBe(1);expect(new Date(retry!.due_at).getTime()-due.getTime()).toBe(630000);
    for(let i=0;i<2;i++)await db.query('SELECT public.telfy_expire_calls($1,$2)',[new Date(due.getTime()+660000).toISOString(),owner]);
    expect((await db.query<{status:string}>('SELECT status FROM public.telfy_calls')).rows[0]?.status).toBe('missed');
    const queue = (await db.query<{state:string;attempt:number;phase:string}>('SELECT state,attempt,phase FROM public.telfy_push_queue')).rows;
    expect(queue).toEqual([{state:'pending',attempt:2,phase:'call'}]);
  });
  it('la scadenza di un account non cambia le chiamate altrui',async()=>{
    await db.query("SELECT public.telfy_expire_calls(now()+interval '1 day',$1)",[other]);
    expect((await db.query<{status:string}>('SELECT status FROM public.telfy_calls')).rows[0]?.status).toBe('ringing');
  });

  it('la scadenza globale conserva Richiamami e annulla solo gli avvisi superati', async () => {
    await db.exec(`UPDATE public.telfy_calls SET attempt=1,due_at=now()-interval '40 seconds';`);
    await db.query(`INSERT INTO public.telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for,state)
      VALUES ($1,$2,0,'call',now(),'scheduled'),($1,$2,1,'call',now(),'scheduled'),
             ($1,$2,2,'prealert',now(),'pending')`, [callId, owner]);
    for (let i=0;i<2;i++) await db.exec('SELECT public.telfy_expire_calls(now());');
    const rows = (await db.query<{attempt:number;phase:string;state:string}>(
      'SELECT attempt,phase,state FROM public.telfy_push_queue ORDER BY attempt,phase')).rows;
    expect(rows).toEqual([
      {attempt:0,phase:'call',state:'cancel_pending'},
      {attempt:1,phase:'call',state:'cancel_pending'},
      {attempt:2,phase:'call',state:'pending'},
      {attempt:2,phase:'prealert',state:'cancel_pending'},
    ]);
  });

  it.each(['answer','snooze'])('dopo la scadenza %s annulla anche Richiamami', async action => {
    await db.exec(`UPDATE public.telfy_calls SET attempt=1,due_at=now()-interval '40 seconds';
      SELECT public.telfy_expire_calls(now());`);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('pending');
    await transition(action);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');
  });

  it('cancellare una chiamata persa annulla Richiamami', async () => {
    await db.exec(`UPDATE public.telfy_calls SET attempt=1,due_at=now()-interval '40 seconds';
      SELECT public.telfy_expire_calls(now());
      UPDATE public.telfy_calls SET status='cancelled';`);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');
  });

  it('non segna persa una chiamata rinviata ancora futura', async () => {
    await transition('snooze');
    await expect(transition('miss')).rejects.toThrow('Call unavailable');
  });

  it.each(['answered', 'completed', 'cancelled'])('non rinvia né segna persa una chiamata %s', async status => {
    await db.query('UPDATE public.telfy_calls SET status=$1', [status]);
    await expect(transition('snooze')).rejects.toThrow('Call unavailable');
    await expect(transition('miss')).rejects.toThrow('Call unavailable');
  });

  it('non consente rinvio o timeout di una chiamata di un altro account', async () => {
    await expect(transition('snooze', other)).rejects.toThrow('Call unavailable');
    await expect(transition('miss', other)).rejects.toThrow('Call unavailable');
  });

  it('invalida i preavvisi precedenti anche al secondo rinvio', async () => {
    await transition('snooze');
    await db.query(`INSERT INTO public.telfy_push_queue(call_id,user_id,attempt,phase,scheduled_for,state)
      VALUES ($1,$2,1,'call',now()+interval '10 minutes','scheduled')`, [callId, owner]);
    await db.exec(`UPDATE public.telfy_calls SET due_at=now()-interval '1 second' WHERE id='${callId}';
      UPDATE public.telfy_push_queue SET state='scheduled';`);
    expect((await transition('snooze')).attempt).toBe(2);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');
  });

  it('mantiene le transizioni riservate al servizio autenticato del server', async () => {
    const result = await db.query<{allowed:boolean}>(`SELECT has_function_privilege('authenticated',
      'public.telfy_transition(uuid,uuid,text,integer)','EXECUTE') AS allowed`);
    expect(result.rows[0]?.allowed).toBe(false);
  });
});