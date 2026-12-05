// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const migration = readFileSync(
  new URL("../../drizzle/migrations/0032_add_faq_guest_rate_limits.sql", import.meta.url),
  "utf8",
);
const hash = "a".repeat(64);

async function allowed(visitor = hash) {
  const result = await db.query<{ allowed: boolean }>(
    "SELECT public.consume_faq_guest_quota($1, 5, 3600) AS allowed",
    [visitor],
  );
  return result.rows[0]?.allowed;
}

describe("F.A.Q. — quota ospite PostgreSQL", () => {
  beforeAll(async () => {
    await db.exec("CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;");
    await db.exec(migration);
    await db.query("SELECT set_config('row_security', 'off', false)");
  });

  afterAll(async () => { await db.close(); });

  it("consente 5 richieste e blocca la sesta nella stessa ora", async () => {
    for (let call = 1; call <= 5; call += 1) {
      expect(await allowed()).toBe(true);
    }
    expect(await allowed()).toBe(false);
    const row = await db.query<{ request_count: number }>(
      "SELECT request_count FROM public.faq_guest_rate_limits WHERE visitor_hash = $1",
      [hash],
    );
    expect(row.rows[0]?.request_count).toBe(6);
  });

  it("riapre la quota dopo un'ora senza toccare gli altri ospiti", async () => {
    await db.query(
      "UPDATE public.faq_guest_rate_limits SET window_started_at = now() - interval '2 hours' WHERE visitor_hash = $1",
      [hash],
    );
    expect(await allowed()).toBe(true);
    expect(await allowed("b".repeat(64))).toBe(true);
    const row = await db.query<{ request_count: number }>(
      "SELECT request_count FROM public.faq_guest_rate_limits WHERE visitor_hash = $1",
      [hash],
    );
    expect(row.rows[0]?.request_count).toBe(1);
  });

  it("non concede la funzione o la tabella a visitatori e account", async () => {
    for (const role of ["anon", "authenticated"]) {
      const privilege = await db.query<{ allowed: boolean }>(
        "SELECT has_function_privilege($1, 'public.consume_faq_guest_quota(text,integer,integer)', 'EXECUTE') AS allowed",
        [role],
      );
      expect(privilege.rows[0]?.allowed).toBe(false);
    }
    const table = await db.query<{ rls: boolean }>(
      "SELECT relrowsecurity AS rls FROM pg_class WHERE oid = 'public.faq_guest_rate_limits'::regclass",
    );
    expect(table.rows[0]?.rls).toBe(true);
  });
});
