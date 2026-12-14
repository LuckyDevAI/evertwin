// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import ts from "typescript";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const compileHandler = (path: string) => ts.transpileModule(
  readFileSync(path, "utf8").replace(/^import .*;\n/gm, ""),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } },
).outputText;

function twinChatHandler({ authenticated = true, active = true } = {}) {
  const events: string[] = [];
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    limit: async () => ({ data: [], error: null }),
  };
  const authClient = {
    auth: {
      getUser: async () => {
        events.push("auth");
        return { data: { user: authenticated ? { id: "account-1" } : null }, error: null };
      },
    },
  };
  const serviceClient = { from: () => query };
  const hasActiveSubscription = vi.fn(async () => {
    events.push("entitlement");
    return active;
  });
  let callback: ((req: Request) => Promise<Response>) | undefined;
  new Function(
    "serve", "createClient", "hasActiveSubscription", "subscriptionRequiredResponse", "Deno", "fetch", "TWIN_NAME",
    compileHandler("supabase/functions/twin-chat/index.ts"),
  )(
    (fn: typeof callback) => { callback = fn; },
    (_url: string, key: string) => key === "fixture-anon" ? authClient : serviceClient,
    hasActiveSubscription,
    () => new Response(JSON.stringify({ error: "subscription_required" }), { status: 402 }),
    { env: { get: (key: string) => ({ LOVABLE_API_KEY: "fixture-ai", SUPABASE_URL: "https://backend.fixture", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", SUPABASE_ANON_KEY: "fixture-anon" } as Record<string, string>)[key] } },
    vi.fn(),
    "Gemello",
  );
  if (!callback) throw new Error("Handler twin-chat non registrato");
  return { call: callback, events, hasActiveSubscription };
}

const twinRequest = () => new Request("https://edge.fixture/twin-chat", {
  method: "POST",
  headers: { Authorization: "Bearer fixture-token", "Content-Type": "application/json" },
  body: JSON.stringify({ action: "list" }),
});

describe("twin-chat — autenticazione prima del piano", () => {
  it("carica le conversazioni senza leggere user prima della sua inizializzazione", async () => {
    const handler = twinChatHandler();
    const response = await handler.call(twinRequest());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ conversations: [] });
    expect(handler.events).toEqual(["auth", "entitlement"]);
    expect(handler.hasActiveSubscription).toHaveBeenCalledWith("account-1");
  });

  it("non controlla il piano quando il token non identifica un utente", async () => {
    const handler = twinChatHandler({ authenticated: false });
    const response = await handler.call(twinRequest());
    expect(response.status).toBe(401);
    expect(handler.hasActiveSubscription).not.toHaveBeenCalled();
  });
});

function heirOtpHandler({ owned = true } = {}) {
  const sendMail = vi.fn().mockResolvedValue({ messageId: "fixture-message" });
  const transporter = { sendMail, close: vi.fn() };
  const heirQuery = {
    select: () => heirQuery,
    eq: () => heirQuery,
    single: async () => ({
      data: owned ? { id: "heir-1", owner_id: "owner-1", heir_email: "erede@example.com", heir_name: "Erede" } : null,
      error: owned ? null : { message: "not found" },
    }),
  };
  const tokenQuery = {
    select: () => tokenQuery,
    eq: () => tokenQuery,
    gt: async () => ({ data: [], error: null }),
    insert: vi.fn(async () => ({ error: null })),
  };
  const profileQuery = {
    select: () => profileQuery,
    eq: () => profileQuery,
    single: async () => ({ data: { display_name: "Titolare" }, error: null }),
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: "owner-1", email: "owner@example.com" } }, error: null }) },
    from: (table: string) => table === "heirs" ? heirQuery : table === "heir_access_tokens" ? tokenQuery : profileQuery,
  };
  let callback: ((req: Request) => Promise<Response>) | undefined;
  new Function(
    "serve", "createClient", "nodemailer", "Deno",
    compileHandler("supabase/functions/send-heir-otp/index.ts"),
  )(
    (fn: typeof callback) => { callback = fn; },
    () => client,
    { createTransport: () => transporter },
    { env: { get: (key: string) => ({ SUPABASE_URL: "https://backend.fixture", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", SMTP_HOST: "smtp.fixture", SMTP_FROM: "noreply@fixture.test" } as Record<string, string>)[key] } },
  );
  if (!callback) throw new Error("Handler send-heir-otp non registrato");
  const call = () => callback(new Request("https://edge.fixture/send-heir-otp", {
    method: "POST",
    headers: { Authorization: "Bearer fixture-owner", "Content-Type": "application/json" },
    body: JSON.stringify({ heirId: "heir-1", anniversaryYear: 2026 }),
  }));
  return { call, sendMail, tokenQuery };
}

describe("send-heir-otp — il titolare può autorizzare il primo invio", () => {
  it("invia il codice anche quando l'erede non ha ancora avuto accesso", async () => {
    const handler = heirOtpHandler();
    const response = await handler.call();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(handler.tokenQuery.insert).toHaveBeenCalledWith(expect.objectContaining({ heir_id: "heir-1", owner_id: "owner-1" }));
    expect(handler.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "erede@example.com" }));
  });

  it("continua a rifiutare un erede che non appartiene al titolare", async () => {
    const handler = heirOtpHandler({ owned: false });
    const response = await handler.call();
    expect(response.status).toBe(403);
    expect(handler.sendMail).not.toHaveBeenCalled();
    expect(handler.tokenQuery.insert).not.toHaveBeenCalled();
  });
});

const ownerId = "00000000-0000-4000-8000-0000000000a1";
const heirAccountId = "00000000-0000-4000-8000-0000000000b1";
const otherAccountId = "00000000-0000-4000-8000-0000000000c1";
const heirId = "00000000-0000-4000-8000-0000000000d1";
const tokenId = "00000000-0000-4000-8000-0000000000e1";
const db = new PGlite();

async function setIdentity(userId: string, email: string) {
  await db.query("SELECT set_config('test.uid', $1, false), set_config('test.email', $2, false)", [userId, email]);
}

describe("verify_heir_otp — consumo del codice e concessione accesso", () => {
  beforeAll(async () => {
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE ROLE service_role;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
      CREATE TABLE public.heirs (
        id uuid PRIMARY KEY, owner_id uuid NOT NULL, heir_email text NOT NULL,
        heir_user_id uuid, access_granted_at timestamptz, is_deleted boolean NOT NULL DEFAULT false,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE public.heir_access_tokens (
        id uuid PRIMARY KEY, heir_id uuid NOT NULL, owner_id uuid NOT NULL,
        otp_code text NOT NULL, anniversary_year integer NOT NULL,
        expires_at timestamptz NOT NULL, used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE FUNCTION public.current_verified_email() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_setting('test.email', true) $$;
      ${readFileSync("drizzle/migrations/0042_fix_heir_otp_access_grant.sql", "utf8")}
    `);
  }, 30000);

  beforeEach(async () => {
    await db.exec("DELETE FROM public.heir_access_tokens; DELETE FROM public.heirs;");
    await db.query("INSERT INTO public.heirs(id, owner_id, heir_email) VALUES ($1, $2, 'erede@example.com')", [heirId, ownerId]);
    await db.query("INSERT INTO public.heir_access_tokens(id, heir_id, owner_id, otp_code, anniversary_year, expires_at) VALUES ($1, $2, $3, 'hash-valid', 2026, now() + interval '1 day')", [tokenId, heirId, ownerId]);
    await setIdentity(heirAccountId, "erede@example.com");
  });

  afterEach(() => { vi.restoreAllMocks(); });
  afterAll(async () => { await db.close(); });

  it("un codice valido viene consumato e collega l'accesso all'erede", async () => {
    const result = await db.query("SELECT * FROM public.verify_heir_otp('hash-valid', 'erede@example.com')");
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ token_id: tokenId, heir_id: heirId, owner_id: ownerId });
    const token = await db.query<{ used_at: string | null }>("SELECT used_at FROM public.heir_access_tokens WHERE id = $1", [tokenId]);
    expect(token.rows[0]?.used_at).not.toBeNull();
    const heir = await db.query<{ heir_user_id: string; access_granted_at: string | null }>("SELECT heir_user_id, access_granted_at FROM public.heirs WHERE id = $1", [heirId]);
    expect(heir.rows[0]?.heir_user_id).toBe(heirAccountId);
    expect(heir.rows[0]?.access_granted_at).not.toBeNull();
  });

  it("lo stesso codice non può essere riutilizzato", async () => {
    await db.query("SELECT * FROM public.verify_heir_otp('hash-valid', 'erede@example.com')");
    const replay = await db.query("SELECT * FROM public.verify_heir_otp('hash-valid', 'erede@example.com')");
    expect(replay.rows).toHaveLength(0);
  });

  it("un altro account non può consumare il codice né ottenere l'accesso", async () => {
    await setIdentity(otherAccountId, "altro@example.com");
    const result = await db.query("SELECT * FROM public.verify_heir_otp('hash-valid', 'erede@example.com')");
    expect(result.rows).toHaveLength(0);
    const token = await db.query<{ used_at: string | null }>("SELECT used_at FROM public.heir_access_tokens WHERE id = $1", [tokenId]);
    expect(token.rows[0]?.used_at).toBeNull();
    const heir = await db.query<{ heir_user_id: string | null; access_granted_at: string | null }>("SELECT heir_user_id, access_granted_at FROM public.heirs WHERE id = $1", [heirId]);
    expect(heir.rows[0]).toMatchObject({ heir_user_id: null, access_granted_at: null });
  });
});
