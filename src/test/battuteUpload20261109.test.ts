// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { safeTelfyOriginal, telfySourceHash, validTelfyText } from '../../supabase/functions/_shared/telfy-catalog';

const db = new PGlite();
const sql = readFileSync(new URL('../../docs/battute-import-2026-11-09.sql', import.meta.url), 'utf8');

describe('Battute — raccolta caricata il 9 novembre', () => {
  beforeAll(async () => {
    await db.exec(`
      CREATE TABLE public.telfy_jokes (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        text text NOT NULL, kind text NOT NULL, language text NOT NULL,
        source text NOT NULL, source_hash text NOT NULL UNIQUE,
        active boolean NOT NULL, origin text NOT NULL,
        source_url text, permission_note text
      );
      CREATE TABLE public.telfy_usage (user_id uuid, used_date date, joke_id bigint);
      INSERT INTO public.telfy_usage VALUES ('00000000-0000-4000-8000-000000000001', '2026-11-09', 1);
    `);
  });
  beforeEach(async () => { await db.exec('DELETE FROM public.telfy_jokes'); });
  afterAll(async () => { await db.close(); });

  it('aggiunge solo i tre contenuti selezionati, validi e italiani al catalogo condiviso', async () => {
    await db.exec(sql);
    const { rows } = await db.query<{ text: string; language: string; active: boolean; source_hash: string }>(
      'SELECT text, language, active, source_hash FROM public.telfy_jokes ORDER BY id',
    );
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.language).toBe('it');
      expect(row.active).toBe(true);
      expect(validTelfyText(row.text)).toBe(true);
      expect(safeTelfyOriginal(row.text)).toBe(true);
      expect(row.source_hash).toBe(await telfySourceHash(row.text));
    }
  });

  it('ripetere la stessa importazione non aggiunge doppioni', async () => {
    await db.exec(sql);
    await db.exec(sql);
    expect((await db.query<{ total: number }>('SELECT count(*)::int AS total FROM public.telfy_jokes')).rows[0]?.total).toBe(3);
  });

  it('non duplica una battuta esistente con punteggiatura e hash differenti', async () => {
    await db.query(`INSERT INTO public.telfy_jokes
      (text,kind,language,source,source_hash,active,origin)
      VALUES ($1,'freddura','it','Raccolta precedente','hash-precedente',true,'authorized')`,
      ["L'APPETITO CAMMINA... Mi è passato l'appetito!"]);
    await db.exec(sql);
    expect((await db.query<{ total: number }>('SELECT count(*)::int AS total FROM public.telfy_jokes')).rows[0]?.total).toBe(3);
  });

  it('conserva la provenienza del file senza abilitare la raccolta automatica dal sito', async () => {
    await db.exec(sql);
    const { rows } = await db.query<{ origin: string; source_url: string; permission_note: string }>(
      'SELECT origin, source_url, permission_note FROM public.telfy_jokes',
    );
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.origin).toBe('authorized');
      expect(row.source_url).toBe('https://www.barzellette.net/battute-freddure.html');
      expect(row.permission_note).toContain('battute-freddure-pag-20-29-2026-11-06.md');
    }
  });

  it('non cambia lo storico delle battute ascoltate dagli account', async () => {
    const before = await db.query('SELECT * FROM public.telfy_usage');
    await db.exec(sql);
    expect((await db.query('SELECT * FROM public.telfy_usage')).rows).toEqual(before.rows);
  });
});