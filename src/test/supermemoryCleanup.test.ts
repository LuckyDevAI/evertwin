// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { describe,it,expect } from 'vitest';
describe('Personal Supermemory key removal on account deletion',()=>{
 it('uses the auth user id, not the independent profile row id, and preserves other users/services',async()=>{
  const db=new PGlite();
  try {
   await db.exec('CREATE TABLE profiles(id uuid primary key,user_id uuid); CREATE TABLE user_api_keys(id text,user_id uuid,provider text);');
   const initial=readFileSync('drizzle/migrations/0052_supermemory_personal_connections.sql','utf8');
   await db.exec(initial.slice(initial.indexOf('CREATE OR REPLACE FUNCTION public.cleanup_supermemory_connection')));
   await db.exec(readFileSync('drizzle/migrations/0053_supermemory_cleanup_account_identity.sql','utf8'));
   await db.exec(`INSERT INTO profiles VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111');
    INSERT INTO user_api_keys VALUES ('mine','11111111-1111-4111-8111-111111111111','supermemory'),('flight','11111111-1111-4111-8111-111111111111','flightaware'),('other','22222222-2222-4222-8222-222222222222','supermemory');
    DELETE FROM profiles WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';`);
   const result=await db.query('SELECT id FROM user_api_keys ORDER BY id');
   expect(result.rows).toEqual([{id:'flight'},{id:'other'}]);
  } finally {await db.close();}
 });
});
