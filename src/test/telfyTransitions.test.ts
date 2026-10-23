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

async function transition(action: string, userId = owner) {
  const result = await db.query<Call>(
    `SELECT c.*, extract(epoch FROM c.due_at-now())::float8 AS delay
     FROM public.telfy_transition($1::uuid,$2::uuid,$3) c`, [userId, callId, action],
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
      ${sqlFile('0015_telfy_repeat_due_snoozes.sql')}
      INSERT INTO public.telfy_jokes(text,source_hash) VALUES ('Battuta di prova','test');`);
  }, 30000);
  beforeEach(async () => {
    await db.exec('DELETE FROM public.telfy_push_queue; DELETE FROM public.telfy_calls;');
    await db.query(`INSERT INTO public.telfy_calls(id,user_id,occurrence_key,kind,message,joke_id,due_at,status)
      VALUES ($1,$2,'test:repeat','test','Stesso messaggio',1,now()-interval '1 second','ringing')`, [callId, owner]);
  });
  afterAll(async () => { await db.close(); });

  it('rinvia la stessa chiamata di altri 20 minuti ogni volta che torna in arrivo', async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (attempt > 1) await db.exec(`UPDATE public.telfy_calls SET due_at=now()-interval '1 second' WHERE id='${callId}';`);
      const call = await transition('snooze');
      expect(call.id).toBe(callId);
      expect(call.status).toBe('snoozed');
      expect(call.attempt).toBe(attempt);
      expect(call.delay).toBe(20 * 60);
      expect(call.message).toBe('Stesso messaggio');
      expect(call.joke_id).toBe(1);
    }
  });

  it('rifiuta un ulteriore rinvio prima dei 20 minuti', async () => {
    await transition('snooze');
    await expect(transition('snooze')).rejects.toThrow('Call unavailable');
    expect((await db.query<{attempt:number}>('SELECT attempt FROM public.telfy_calls')).rows[0]?.attempt).toBe(1);
  });

  it('non permette di rispondere prima del nuovo orario', async () => {
    await transition('snooze');
    await expect(transition('answer')).rejects.toThrow('Call unavailable');
  });

  it.each(['pending', 'ringing', 'snoozed'])('segna persa una chiamata %s senza risposta quando è già dovuta', async status => {
    await db.query('UPDATE public.telfy_calls SET status=$1', [status]);
    expect((await transition('miss')).status).toBe('missed');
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
      VALUES ($1,$2,1,'call',now()+interval '20 minutes','scheduled')`, [callId, owner]);
    await db.exec(`UPDATE public.telfy_calls SET due_at=now()-interval '1 second' WHERE id='${callId}';
      UPDATE public.telfy_push_queue SET state='scheduled';`);
    expect((await transition('snooze')).attempt).toBe(2);
    expect((await db.query<{state:string}>('SELECT state FROM public.telfy_push_queue')).rows[0]?.state).toBe('cancel_pending');
  });

  it('mantiene le transizioni riservate al servizio autenticato del server', async () => {
    const result = await db.query<{allowed:boolean}>(`SELECT has_function_privilege('authenticated',
      'public.telfy_transition(uuid,uuid,text)','EXECUTE') AS allowed`);
    expect(result.rows[0]?.allowed).toBe(false);
  });
});