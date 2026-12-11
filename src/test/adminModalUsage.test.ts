// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('Contatore Modal admin', () => {
  it('somma il mese e il giorno UTC, include errori e nega gli altri account', async () => {
    const db = new PGlite();
    try {
      await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
        CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '11111111-1111-4111-8111-111111111111'::uuid $$;
        CREATE TYPE public.app_role AS ENUM ('admin');
        CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
        CREATE TABLE public.openvoice_usage(characters integer, success boolean, created_at timestamptz);
        INSERT INTO public.openvoice_usage VALUES (100,true,now()),(40,false,now()),(999,true,date_trunc('month',now()) - interval '1 second');`);
      await db.exec(readFileSync('drizzle/migrations/0036_admin_modal_usage_counter.sql','utf8'));
      const result = await db.query<{ stats: Record<string, number> }>('SELECT public.admin_modal_usage() AS stats');
      expect(result.rows[0].stats).toMatchObject({ requests: 2, successes: 1, errors: 1, characters: 140, today_requests: 2, today_characters: 140 });
      await db.exec('CREATE OR REPLACE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$');
      await expect(db.query('SELECT public.admin_modal_usage()')).rejects.toThrow('Not authorized');
      await db.exec('CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT null::uuid $$');
      await expect(db.query('SELECT public.admin_modal_usage()')).rejects.toThrow('Not authorized');
    } finally { await db.close(); }
  });
});