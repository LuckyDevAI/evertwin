// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { safeTelfyOriginal, telfySourceHash, validTelfyText } from '../../supabase/functions/_shared/telfy-catalog';

const db = new PGlite();
const sql = readFileSync(new URL('../../docs/battute-import-2026-11-18.sql', import.meta.url), 'utf8');

describe('Battute — raccolta caricata il 18 novembre', () => {
  beforeAll(async () => {
    await db.exec(`
      CREATE TABLE public.telfy_jokes (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        text text NOT NULL, kind text NOT NULL, language text NOT NULL,
        source text NOT NULL, source_hash text NOT NULL UNIQUE,
        active boolean NOT NULL, origin text NOT NULL,
        source_url text, permission_note text
      );
    `);
  });
  beforeEach(async () => { await db.exec('DELETE FROM public.telfy_jokes'); });
  afterAll(async () => { await db.close(); });

  it('aggiunge 71 contenuti filtrati, validi e italiani al catalogo condiviso', async () => {
    await db.exec(sql);
    const { rows } = await db.query<{ text: string; language: string; active: boolean; source_hash: string }>(
      'SELECT text, language, active, source_hash FROM public.telfy_jokes ORDER BY id',
    );
    expect(rows).toHaveLength(71);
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
    expect((await db.query<{ total: number }>('SELECT count(*)::int AS total FROM public.telfy_jokes')).rows[0]?.total).toBe(71);
  });

  it('non duplica una battuta esistente con punteggiatura e hash differenti', async () => {
    await db.query(`INSERT INTO public.telfy_jokes
      (text,kind,language,source,source_hash,active,origin)
      VALUES ($1,'freddura','it','Raccolta precedente','hash-precedente',true,'authorized')`,
      ["SAI COS'È UNA MOZZARELLA?? una bufala..."]);
    await db.exec(sql);
    expect((await db.query<{ total: number }>('SELECT count(*)::int AS total FROM public.telfy_jokes')).rows[0]?.total).toBe(71);
  });

  it('conserva la provenienza del file senza abilitare la raccolta automatica dal sito', async () => {
    await db.exec(sql);
    const { rows } = await db.query<{ origin: string; source_url: string; permission_note: string }>(
      'SELECT origin, source_url, permission_note FROM public.telfy_jokes',
    );
    for (const row of rows) {
      expect(row.origin).toBe('authorized');
      expect(row.source_url).toBe('https://www.barzellette.net/battute-freddure.html');
      expect(row.permission_note).toContain('Battute_estratte_pasted-3.md');
      expect(row.permission_note).toContain('nessuna acquisizione automatica');
    }
  });
});
