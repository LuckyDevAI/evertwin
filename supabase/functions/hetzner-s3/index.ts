// Heavy files (videos, vault files, encrypted backups) on Hetzner Object Storage.
// The browser only ever receives short-lived signed links scoped to the caller's own folder.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { isAdminUser } from "../_shared/is-admin.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { HEAVY_KINDS, HEAVY_LIMITS, deleteKeys, hetznerConfig, listPrefix, objectUrl, ownedKey, presignUrl, s3Fetch, uploadRule, userPrefix, type HeavyKind, type S3Config } from "../_shared/hetzner-s3.ts";

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const kind = z.enum(HEAVY_KINDS);
const keys = z.array(z.string().max(200)).min(1).max(50);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sign-upload"), kind, size: z.number().int().positive(), contentType: z.string().max(100).default(""), ext: z.string().regex(/^[a-z0-9]{1,8}$/) }),
  z.object({ action: z.literal("sign-download"), keys }),
  z.object({ action: z.literal("delete"), keys }),
  z.object({ action: z.literal("usage") }),
  z.object({ action: z.literal("list"), kind }),
  z.object({ action: z.literal("health") }),
]);

const CORS_XML = `<CORSConfiguration><CORSRule><AllowedOrigin>*</AllowedOrigin><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>`;
let corsReady: Promise<string> | null = null;
/** Browser uploads need the bucket to accept cross-origin PUT; set it once if missing. */
function ensureCors(cfg: S3Config) {
  corsReady ??= (async () => {
    const current = await s3Fetch(cfg, "GET", "", { cors: "" });
    const text = await current.text();
    if (current.ok && text.includes("<AllowedMethod>PUT</AllowedMethod>")) return "present";
    const { createHash } = await import("node:crypto");
    const put = await s3Fetch(cfg, "PUT", "", { cors: "" }, CORS_XML, { "content-md5": createHash("md5").update(CORS_XML).digest("base64") });
    await put.body?.cancel();
    if (!put.ok) throw new Error(`cors ${put.status}`);
    return "configured";
  })().catch((e) => { corsReady = null; console.error("hetzner cors setup failed:", String(e).slice(0, 120)); return "failed"; });
  return corsReady;
}

async function usage(cfg: S3Config, userId: string, which: readonly HeavyKind[] = HEAVY_KINDS) {
  const out: Record<string, number> = {};
  await Promise.all(which.map(async (k) => { out[k] = (await listPrefix(cfg, userPrefix(k, userId))).reduce((s, o) => s + o.size, 0); }));
  return out;
}

async function health(cfg: S3Config) {
  const report: Record<string, unknown> = { cors: await ensureCors(cfg) };
  const key = `selftest/${crypto.randomUUID()}.txt`, body = new TextEncoder().encode("gemello"), { origin, host, path } = objectUrl(cfg, key);
  const put = await fetch(await presignUrl({ cfg, method: "PUT", origin, host, path, expires: 120, headers: { "content-length": String(body.length), "content-type": "text/plain" } }), { method: "PUT", body, headers: { "Content-Type": "text/plain" } });
  report.put = put.status; await put.body?.cancel();
  const wrong = await fetch(await presignUrl({ cfg, method: "PUT", origin, host, path, expires: 120, headers: { "content-length": "3", "content-type": "text/plain" } }), { method: "PUT", body, headers: { "Content-Type": "text/plain" } });
  report.oversizedPutRejected = wrong.status; await wrong.body?.cancel();
  const get = await fetch(await presignUrl({ cfg, method: "GET", origin, host, path, expires: 120 }));
  report.get = get.status; report.roundTrip = (await get.text()) === "gemello";
  const pre = await fetch(`${origin}${path}`, { method: "OPTIONS", headers: { Origin: "https://gemellodigitale.io", "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" } });
  report.preflight = pre.status; report.preflightOrigin = pre.headers.get("access-control-allow-origin"); await pre.body?.cancel();
  report.listed = (await listPrefix(cfg, "selftest/")).some((o) => o.key === key);
  report.deleteFailures = await deleteKeys(cfg, [key]);
  const totals: Record<string, { files: number; bytes: number }> = {};
  for (const k of HEAVY_KINDS) { const objs = await listPrefix(cfg, `${k}/`); totals[k] = { files: objs.length, bytes: objs.reduce((s, o) => s + o.size, 0) }; }
  report.totals = totals;
  return report;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const cfg = hetznerConfig((n) => Deno.env.get(n));
  if (!cfg) return json({ error: "storage_not_configured" }, 503);
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const body = parsed.data;
    const cron = authenticateCronRequest(req) === null;
    if (cron) {
      if (body.action !== "health") return json({ error: "Forbidden" }, 403);
      const report = await health(cfg); console.log("hetzner health", JSON.stringify(report)); return json(report);
    }
    const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
    if (!token) return json({ error: "Unauthorized" }, 401);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return json({ error: "Unauthorized" }, 401);

    switch (body.action) {
      case "health": {
        if (!(await isAdminUser(user.id))) return json({ error: "Forbidden" }, 403);
        return json(await health(cfg));
      }
      case "usage": return json({ usage: await usage(cfg, user.id), limits: HEAVY_LIMITS });
      case "list": return json({ objects: (await listPrefix(cfg, userPrefix(body.kind, user.id))).sort((a, b) => b.lastModified.localeCompare(a.lastModified)) });
      case "sign-upload": {
        if (!(await hasActiveSubscription(user.id))) return subscriptionRequiredResponse(corsHeaders);
        const used = (await usage(cfg, user.id, [body.kind]))[body.kind];
        const rule = uploadRule(body.kind, body.size, body.contentType, used);
        if (!rule.ok) return json({ error: rule.error, used, limit: HEAVY_LIMITS[body.kind] }, rule.error === "quota" ? 413 : 400);
        await ensureCors(cfg);
        const key = `${userPrefix(body.kind, user.id)}${Date.now()}-${crypto.randomUUID()}.${body.ext}`, { origin, host, path } = objectUrl(cfg, key);
        const url = await presignUrl({ cfg, method: "PUT", origin, host, path, expires: 3600, headers: { "content-length": String(body.size), "content-type": rule.contentType } });
        return json({ key, url, contentType: rule.contentType });
      }
      case "sign-download": {
        if (body.keys.some((k) => !ownedKey(k, user.id))) return json({ error: "Forbidden" }, 403);
        const urls: Record<string, string> = {};
        for (const k of body.keys) { const { origin, host, path } = objectUrl(cfg, k); urls[k] = await presignUrl({ cfg, method: "GET", origin, host, path, expires: 3600 }); }
        return json({ urls });
      }
      case "delete": {
        if (body.keys.some((k) => !ownedKey(k, user.id))) return json({ error: "Forbidden" }, 403);
        const failed = await deleteKeys(cfg, body.keys);
        return failed ? json({ error: "delete_failed", failed }, 502) : json({ ok: true });
      }
    }
  } catch (e) {
    console.error("hetzner-s3 error:", String(e).slice(0, 200));
    return json({ error: "storage_unavailable" }, 502);
  }
});
