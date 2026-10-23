// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pauseTelfyCatalog } from '../../supabase/functions/_shared/telfy-catalog-errors';

const db=new PGlite();
const sql=readFileSync(new URL('../../drizzle/migrations/0016_telfy_catalog_word_limit_and_monthly_jobs.sql',import.meta.url),'utf8');
const emptyBatchSql=readFileSync(new URL('../../drizzle/migrations/0017_telfy_catalog_empty_batch_pause.sql',import.meta.url),'utf8');
describe('Telfy — catalogo PostgreSQL',()=>{
  beforeAll(async()=>{
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
      CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
      CREATE TABLE public.telfy_jokes(id bigserial PRIMARY KEY,text text NOT NULL CONSTRAINT telfy_jokes_text_check CHECK(length(text) BETWEEN 3 AND 900),kind text DEFAULT 'battuta',language text DEFAULT 'it',source text,source_hash text UNIQUE,active boolean DEFAULT true);
      ${sql}
      ${emptyBatchSql}`);
  },30000);
  beforeEach(async()=>{await db.exec('DELETE FROM public.telfy_catalog_runs; DELETE FROM public.telfy_jokes; DELETE FROM public.telfy_catalog_config; INSERT INTO public.telfy_catalog_config(id) VALUES(1);');});
  afterAll(async()=>{await db.close();});
  it.each([10,20,30,190])('salva %i parole senza imporre 900 caratteri',async n=>{
    const text=Array(n).fill('precipitevolissimevolmente').join(' ');
    await db.query('INSERT INTO public.telfy_jokes(text,source_hash) VALUES($1,$2)',[text,String(n)]);
    expect((await db.query<{n:number}>('SELECT public.telfy_word_count(text) n FROM public.telfy_jokes')).rows[0]?.n).toBe(n);
  });
  it('rifiuta 191 parole anche con inserimento diretto',async()=>{
    await expect(db.query('INSERT INTO public.telfy_jokes(text) VALUES($1)',[Array(191).fill('parola').join(' ')])).rejects.toThrow('telfy_jokes_text_check');
  });
  it('conta spazi non separabili e ritorni a capo come il contatore condiviso',async()=>{
    expect((await db.query<{n:number}>('SELECT public.telfy_word_count($1) n',[' Uno\n due\t tre\u00a0quattro\u202fcinque '])).rows[0]?.n).toBe(5);
  });
  it('una sola esecuzione per mese e nessun duplicato di testo',async()=>{
    const first=(await db.query<{id:string}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id;
    expect(first).toBeTruthy();
    expect((await db.query<{id:string|null}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id).toBeNull();
    const batch=JSON.stringify([{text:'Il calendario ha sempre appuntamenti.',kind:'freddura',source_hash:'unique'},{text:'Il calendario ha sempre appuntamenti.',kind:'freddura',source_hash:'unique'}]);
    expect((await db.query<{n:number}>('SELECT public.telfy_catalog_finish($1,$2,$3::jsonb,0) n',['2026-11',first,batch])).rows[0]?.n).toBe(1);
    expect((await db.query<{id:string|null}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id).toBeNull();
  });
  it('un lotto di soli duplicati non consuma il mese e richiede ripresa esplicita',async()=>{
    const item={text:'Il calendario ha sempre appuntamenti.',kind:'freddura',source_hash:'existing'};
    await db.query('INSERT INTO public.telfy_jokes(text,source_hash) VALUES($1,$2)',[item.text,item.source_hash]);
    const lease=(await db.query<{id:string}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id;
    expect((await db.query<{n:number}>('SELECT public.telfy_catalog_finish($1,$2,$3::jsonb,0) n',['2026-11',lease,JSON.stringify([item])])).rows[0]?.n).toBe(0);
    expect((await db.query<{status:string}>('SELECT status FROM public.telfy_catalog_runs')).rows[0]?.status).toBe('paused');
    expect((await db.query<{id:string|null}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id).toBeNull();
    expect((await db.query<{id:string}>('SELECT public.telfy_catalog_claim($1,true) id',['2026-11'])).rows[0]?.id).toBeTruthy();
  });
  it('una negazione sospende aggiornamenti fino alla ripresa esplicita',async()=>{
    const lease=(await db.query<{id:string}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id;
    await db.query('SELECT public.telfy_catalog_fail($1,$2,$3,true)',['2026-11',lease,'Permission denied']);
    expect((await db.query<{id:string|null}>('SELECT public.telfy_catalog_claim($1) id',['2026-11'])).rows[0]?.id).toBeNull();
    expect((await db.query<{id:string}>('SELECT public.telfy_catalog_claim($1,true) id',['2026-11'])).rows[0]?.id).toBeTruthy();
  });
  it('le funzioni di aggiornamento non sono eseguibili dagli account',async()=>{
    for(const f of ['telfy_catalog_claim(text,boolean)','telfy_catalog_finish(text,uuid,jsonb,integer)','telfy_catalog_fail(text,uuid,text,boolean)'])
      expect((await db.query<{allowed:boolean}>('SELECT has_function_privilege($1,$2,$3) allowed',['authenticated','public.'+f,'EXECUTE'])).rows[0]?.allowed).toBe(false);
  });
  it('una fonte non può essere autorizzata senza prova e approvatore',async()=>{
    await expect(db.exec("INSERT INTO public.telfy_catalog_sources(id,name,status) VALUES('s','Sito','authorized')")).rejects.toThrow('telfy_catalog_sources_check');
  });
});
describe('Telfy — interruzione su rifiuti del servizio',()=>{
  it.each([400,401,402,403,404,405,422])('sospende su %i senza retry o fallback',status=>expect(pauseTelfyCatalog(status)).toBe(true));
  it('un limite temporaneo attende la successiva esecuzione programmata',()=>expect(pauseTelfyCatalog(429)).toBe(false));
  it('sospende un output rifiutato o non valido',()=>expect(pauseTelfyCatalog(500,true)).toBe(true));
  it('non classifica un guasto temporaneo come rifiuto',()=>expect(pauseTelfyCatalog(503)).toBe(false));
});