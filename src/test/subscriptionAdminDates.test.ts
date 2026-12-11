// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { subscriptionDateValue } from '@/lib/subscriptionAdminDates';
import { verifiedStoreMetadata, existingSubscriptionMetadata } from '../../supabase/functions/validate-purchase/subscription-metadata';

const user = '11111111-1111-4111-8111-111111111111';
const sub = '22222222-2222-4222-8222-222222222222';
describe('Date e provenienza amministrativa', () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
      CREATE TYPE public.app_role AS ENUM ('admin');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
      CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.admin',true),'false')='true' $$;
      CREATE TABLE public.profiles (user_id uuid,email text);
      CREATE TABLE public.subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, plan text, storage_limit_gb integer,price_yearly numeric,starts_at timestamptz,expires_at timestamptz,is_active boolean DEFAULT true,updated_at timestamptz);
      CREATE FUNCTION public.admin_get_subscriptions() RETURNS TABLE(subscription_id uuid,user_id uuid) LANGUAGE sql AS $$ SELECT id,user_id FROM public.subscriptions $$;
      INSERT INTO public.subscriptions VALUES ('${sub}','${user}','argento',5,10,'2026-01-01T14:32:10Z','2027-01-01T14:32:10Z',true,now());
      CREATE TABLE public.signup_fixture (id uuid, email text);`);
    await db.exec(readFileSync('drizzle/migrations/0037_subscription_origin_and_admin_dates.sql','utf8'));
  });
  afterAll(async () => { await db.close(); });

  it('non deduce un pagamento né modifica il piano storico Argento', async () => {
    const { rows } = await db.query(`SELECT plan,source,paid_at,admin_action_at,extract(year from expires_at)::int AS year FROM public.subscriptions WHERE id='${sub}'`);
    expect(rows).toEqual([{ plan:'argento',source:'unknown',paid_at:null,admin_action_at:null,year:2027 }]);
  });
  it('registra la prova alla registrazione senza un pagamento', async () => {
    await db.exec(`CREATE TRIGGER signup AFTER INSERT ON public.signup_fixture FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
      INSERT INTO public.signup_fixture VALUES ('33333333-3333-4333-8333-333333333333','trial@example.test');`);
    const { rows } = await db.query(`SELECT source,paid_at,extract(epoch from expires_at-starts_at)::int AS seconds FROM public.subscriptions WHERE user_id='33333333-3333-4333-8333-333333333333'`);
    expect(rows).toEqual([{source:'trial',paid_at:null,seconds:604800}]);
  });
  it('nega lettura e modifica senza ruolo admin', async () => {
    await db.exec(`SET test.uid='${user}'; SET test.admin='false';`);
    await expect(db.query('SELECT public.admin_get_subscription_details()')).rejects.toThrow('Access denied');
    await expect(db.query(`SELECT public.admin_update_subscription_dates('${sub}','2026-01-01','2027-01-01')`)).rejects.toThrow('Access denied');
  });
  it('assegna un piano admin con autore e data, non con un pagamento', async () => {
    await db.exec(`SET test.admin='true'; INSERT INTO public.subscriptions(user_id,plan,starts_at,expires_at) VALUES ('${user}','oro',now(),now()+interval '1 year');`);
    const { rows } = await db.query(`SELECT source,admin_action_by::text,admin_action_at IS NOT NULL AS stamped,paid_at FROM public.subscriptions WHERE plan='oro'`);
    expect(rows).toEqual([{source:'admin',admin_action_by:user,stamped:true,paid_at:null}]);
  });
  it('modifica solo il piano selezionato e conserva il pagamento documentato', async () => {
    await db.exec(`SET test.uid=''; UPDATE public.subscriptions SET paid_at='2026-01-01',source='store_apple' WHERE id='${sub}'; SET test.uid='${user}';
      SELECT public.admin_update_subscription_dates('${sub}','2026-01-02','2027-02-01');`);
    const { rows } = await db.query(`SELECT source,paid_at::date::text AS paid,expires_at::date::text AS expiry,admin_action_by::text FROM public.subscriptions WHERE id='${sub}'`);
    expect(rows).toEqual([{source:'admin',paid:'2026-01-01',expiry:'2027-02-01',admin_action_by:user}]);
    expect((await db.query(`SELECT count(*)::int AS count FROM public.subscriptions WHERE plan='oro' AND expires_at>now()`)).rows).toEqual([{count:1}]);
  });
  it('rifiuta scadenze prima dell’inizio e identificativi inesistenti', async () => {
    await expect(db.query(`SELECT public.admin_update_subscription_dates('${sub}','2027-01-01','2026-01-01')`)).rejects.toThrow('Invalid subscription dates');
    await expect(db.query(`SELECT public.admin_update_subscription_dates('44444444-4444-4444-8444-444444444444','2026-01-01','2027-01-01')`)).rejects.toThrow('Subscription not found');
  });
  it('restituisce le informazioni documentate all’amministratore', async () => {
    const { rows } = await db.query<{data: Array<{subscription_id:string;source:string}>}>('SELECT public.admin_get_subscription_details() AS data');
    expect(rows[0].data.find(r => r.subscription_id === sub)?.source).toBe('admin');
  });
  it('conserva l’istante UTC della data non modificata', () => {
    expect(subscriptionDateValue('2026-12-11','2026-12-11T16:23:45+00:00')).toBe('2026-12-11T16:23:45+00:00');
    expect(subscriptionDateValue('2026-12-12','2026-12-11T16:23:45Z')).toBe('2026-12-12T00:00:00.000Z');
    expect(() => subscriptionDateValue('2026-02-30',null)).toThrow('Data non valida');
  });
});

describe('Metadati dalle ricevute verificate', () => {
  const purchaseDate = Date.parse('2026-01-01T10:20:30Z');
  it('registra la data Apple di produzione e distingue le prove', () => {
    expect(verifiedStoreMetadata('ios',{purchaseDate,environment:'Production'}).paid_at).toBe('2026-01-01T10:20:30.000Z');
    const trial = verifiedStoreMetadata('ios',{purchaseDate,environment:'Production',offerDiscountType:'FREE_TRIAL'});
    expect(trial.source).toBe('store_apple_trial');
    expect(trial.paid_at).toBeNull();
  });
  it('non presenta acquisti sandbox come pagamenti reali', () => {
    expect(verifiedStoreMetadata('ios',{purchaseDate,environment:'Sandbox'})).toMatchObject({source:'store_apple_test',paid_at:null});
    expect(verifiedStoreMetadata('android',{startTimeMillis:String(purchaseDate),paymentState:1,purchaseType:0})).toMatchObject({source:'store_google_test',paid_at:null});
  });
  it('non confonde l’attivazione Google con un pagamento di rinnovo', () => {
    expect(verifiedStoreMetadata('android',{startTimeMillis:String(purchaseDate),paymentState:1})).toMatchObject({source:'store_google',starts_at:'2026-01-01T10:20:30.000Z',paid_at:null});
    expect(verifiedStoreMetadata('android',{paymentState:2})).toMatchObject({source:'store_google_trial',paid_at:null});
  });
  it('riletture identiche preservano date admin, rinnovi aggiornano la scadenza', () => {
    const existing = {source:'admin',starts_at:'2026-01-02T00:00:00Z',expires_at:'2027-01-01T00:00:00Z',paid_at:null};
    const metadata = verifiedStoreMetadata('ios',{purchaseDate,environment:'Production'});
    expect(existingSubscriptionMetadata(existing,metadata,existing.expires_at)).toMatchObject({source:'admin',starts_at:existing.starts_at,expires_at:existing.expires_at});
    expect(existingSubscriptionMetadata(existing,metadata,'2028-01-01T00:00:00Z')).toMatchObject({source:'store_apple',expires_at:'2028-01-01T00:00:00Z',paid_at:metadata.paid_at});
  });
  it('il ripristino aggiunge dati mancanti senza accorciare la scadenza', () => {
    const existing = {source:'unknown',starts_at:'2026-01-02T00:00:00Z',expires_at:'2027-01-01T00:00:00Z',paid_at:null};
    expect(existingSubscriptionMetadata(existing,verifiedStoreMetadata('ios',{purchaseDate,environment:'Production'}),'2026-12-01T00:00:00Z'))
      .toMatchObject({source:'store_apple',starts_at:'2026-01-01T10:20:30.000Z',expires_at:existing.expires_at});
  });
});