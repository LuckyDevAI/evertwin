// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
describe('Legacy voice migration and permissions',()=>{
  it('keeps exactly ten members, scopes reads and refuses self-enrollment',async()=>{
    const db=new PGlite();
    try{
      const migration=readFileSync('drizzle/migrations/0055_legacy_elevenlabs_access.sql','utf8');
      const ids=[...new Set(migration.match(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g))];
      await db.exec(`CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
        CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
        GRANT USAGE ON SCHEMA auth TO authenticated;
        CREATE TABLE public.profiles(user_id uuid PRIMARY KEY);`);
      for(const id of ids) await db.query('INSERT INTO profiles VALUES ($1)',[id]);
      await db.exec(migration);await db.exec(readFileSync('drizzle/migrations/0056_voice_access_policy_initplan.sql','utf8'));
      expect((await db.query<{n:number}>('SELECT count(*)::int AS n FROM elevenlabs_access')).rows[0].n).toBe(10);
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[ids[0]]); await db.exec('SET ROLE authenticated');
      expect((await db.query('SELECT user_id FROM elevenlabs_access')).rows).toEqual([{user_id:ids[0]}]);
      await expect(db.query('INSERT INTO elevenlabs_access(user_id) VALUES ($1)',['22222222-2222-4222-8222-222222222222'])).rejects.toThrow(/permission denied/);
      await expect(db.query('UPDATE elevenlabs_access SET user_id=$1',['22222222-2222-4222-8222-222222222222'])).rejects.toThrow(/permission denied/);
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",['22222222-2222-4222-8222-222222222222']);
      expect((await db.query('SELECT user_id FROM elevenlabs_access')).rows).toEqual([]);
    } finally { await db.close(); }
  });
});