// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { FREE_TRIAL_DAYS, freeTrialTimeLeft, isFreeAccess } from "@/lib/subscriptionRules";

describe("Prova gratuita nuovi account", () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(`
      CREATE TABLE public.profiles (user_id uuid, email text);
      CREATE TABLE public.subscriptions (
        user_id uuid, plan text, storage_limit_gb integer, price_yearly numeric,
        starts_at timestamptz, expires_at timestamptz
      );
      CREATE TABLE public.signup_fixture (id uuid, email text);
      INSERT INTO public.subscriptions VALUES ('00000000-0000-0000-0000-000000000001', 'argento', 5, 10, '2026-01-01', '2027-01-01');
    `);
    await db.exec(readFileSync("drizzle/migrations/0031_seven_day_new_account_trial.sql", "utf8"));
    await db.exec(`
      CREATE TRIGGER signup AFTER INSERT ON public.signup_fixture
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
      INSERT INTO public.signup_fixture VALUES ('00000000-0000-0000-0000-000000000002', 'trial@example.test');
    `);
  });
  afterAll(async () => { await db.close(); });

  it("assegna esattamente 7 giorni e 1 GB senza addebito", async () => {
    expect(FREE_TRIAL_DAYS).toBe(7);
    const { rows } = await db.query(`SELECT plan, storage_limit_gb, price_yearly::float8 AS price,
      extract(epoch FROM expires_at-starts_at)::float8 AS seconds
      FROM public.subscriptions WHERE user_id='00000000-0000-0000-0000-000000000002'`);
    expect(rows).toEqual([{ plan: "free", storage_limit_gb: 1, price: 0, seconds: 604800 }]);
  });

  it("non modifica scadenze o diritti del vecchio piano Argento", async () => {
    const { rows } = await db.query(`SELECT plan, storage_limit_gb, expires_at::date::text AS expiry
      FROM public.subscriptions WHERE user_id='00000000-0000-0000-0000-000000000001'`);
    expect(rows).toEqual([{ plan: "argento", storage_limit_gb: 5, expiry: "2027-01-01" }]);
  });

  it("non classifica un piano a pagamento come accesso gratuito", () => {
    expect(isFreeAccess("free")).toBe(true);
    expect(isFreeAccess("oro")).toBe(false);
    expect(isFreeAccess("einstenio")).toBe(false);
  });

  it("termina la prova esattamente dopo 7 giorni senza un ottavo giorno gratuito", () => {
    const created = "2026-12-04T09:00:00Z";
    expect(freeTrialTimeLeft(created, null, Date.parse("2026-12-11T08:59:59Z"))).toEqual({ active: true, daysLeft: 1 });
    expect(freeTrialTimeLeft(created, null, Date.parse("2026-12-11T09:00:00Z"))).toEqual({ active: false, daysLeft: 0 });
  });

  it("mantiene i 10 giorni già assegnati ad account esistenti", () => {
    expect(freeTrialTimeLeft("2026-12-01T09:00:00Z", "2026-12-11T09:00:00Z", Date.parse("2026-12-09T09:00:00Z")))
      .toEqual({ active: true, daysLeft: 2 });
  });
});