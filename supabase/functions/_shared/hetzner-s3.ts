// Hetzner Object Storage (S3-compatible) helpers: AWS Signature V4 with WebCrypto only,
// so the same module runs in edge functions and in unit tests. Credentials never leave the server.
export type S3Config = { accessKey: string; secretKey: string; endpoint: string; bucket: string; region: string };
export type S3Object = { key: string; size: number; lastModified: string };

export const HEAVY_KINDS = ["videos", "cassaforte", "backups"] as const;
export type HeavyKind = (typeof HEAVY_KINDS)[number];
const GB = 1024 * 1024 * 1024;
/** Per-account space on the external bucket; videos mirrors the app's existing 3 GB video allowance. */
export const HEAVY_LIMITS: Record<HeavyKind, number> = { videos: 3 * GB, cassaforte: 1 * GB, backups: 0.5 * GB };

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const rfc3986 = (v: string) => encodeURIComponent(v).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const encodePath = (p: string) => p.split("/").map(rfc3986).join("/");
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(msg));
}
export async function sha256Hex(data: string | Uint8Array) {
  return hex(await crypto.subtle.digest("SHA-256", (typeof data === "string" ? enc.encode(data) : data) as BufferSource));
}
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const canonicalQuery = (q: Record<string, string>) => Object.keys(q).sort().map((k) => `${rfc3986(k)}=${rfc3986(q[k])}`).join("&");

async function signature(cfg: Pick<S3Config, "secretKey" | "region">, amzDate: string, canonicalRequest: string) {
  const day = amzDate.slice(0, 8), scope = `${day}/${cfg.region}/s3/aws4_request`;
  let key: ArrayBuffer = await hmac(enc.encode(`AWS4${cfg.secretKey}`), day);
  for (const part of [cfg.region, "s3", "aws4_request"]) key = await hmac(key, part);
  return hex(await hmac(key, ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonicalRequest)].join("\n")));
}

/** Path-style object location inside the configured bucket. */
export function objectUrl(cfg: S3Config, key = "") {
  const base = new URL(cfg.endpoint);
  return { host: base.host, path: `/${cfg.bucket}${key ? `/${key}` : ""}`, origin: base.origin };
}

/** Presigned URL. Extra signed headers (content-length, content-type) pin what the browser may upload. */
export async function presignUrl(o: {
  cfg: Pick<S3Config, "accessKey" | "secretKey" | "region">; method: "GET" | "PUT"; origin: string; host: string; path: string;
  expires: number; headers?: Record<string, string>; now?: Date;
}) {
  const amzDate = stamp(o.now ?? new Date());
  const headers: Record<string, string> = { host: o.host };
  for (const [k, v] of Object.entries(o.headers ?? {})) headers[k.toLowerCase()] = String(v).trim();
  const names = Object.keys(headers).sort();
  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${o.cfg.accessKey}/${amzDate.slice(0, 8)}/${o.cfg.region}/s3/aws4_request`,
    "X-Amz-Date": amzDate, "X-Amz-Expires": String(o.expires), "X-Amz-SignedHeaders": names.join(";"),
  };
  const canonical = [o.method, encodePath(o.path), canonicalQuery(query), names.map((n) => `${n}:${headers[n]}\n`).join(""), names.join(";"), "UNSIGNED-PAYLOAD"].join("\n");
  return `${o.origin}${encodePath(o.path)}?${canonicalQuery(query)}&X-Amz-Signature=${await signature(o.cfg, amzDate, canonical)}`;
}

/** Server-to-bucket request signed in the Authorization header. */
export async function s3Fetch(cfg: S3Config, method: string, key: string, query: Record<string, string> = {}, body?: string, extra: Record<string, string> = {}) {
  const { host, path, origin } = objectUrl(cfg, key), amzDate = stamp(new Date());
  const headers: Record<string, string> = { host, "x-amz-date": amzDate, "x-amz-content-sha256": await sha256Hex(body ?? ""), ...extra };
  const names = Object.keys(headers).sort(), qs = canonicalQuery(query);
  const canonical = [method, encodePath(path), qs, names.map((n) => `${n}:${headers[n]}\n`).join(""), names.join(";"), headers["x-amz-content-sha256"]].join("\n");
  const scope = `${amzDate.slice(0, 8)}/${cfg.region}/s3/aws4_request`;
  const { host: _h, ...sent } = headers;
  return fetch(`${origin}${encodePath(path)}${qs ? `?${qs}` : ""}`, {
    method, body, signal: AbortSignal.timeout(20000),
    headers: { ...sent, Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKey}/${scope}, SignedHeaders=${names.join(";")}, Signature=${await signature(cfg, amzDate, canonical)}` },
  });
}

const unxml = (v: string) => v.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
export function parseListXml(xml: string): { objects: S3Object[]; next: string | null } {
  const objects: S3Object[] = [];
  for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const key = /<Key>([\s\S]*?)<\/Key>/.exec(m[1])?.[1], size = Number(/<Size>(\d+)<\/Size>/.exec(m[1])?.[1]);
    if (key && Number.isFinite(size)) objects.push({ key: unxml(key), size, lastModified: /<LastModified>([^<]+)<\/LastModified>/.exec(m[1])?.[1] ?? "" });
  }
  const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
  return { objects, next: truncated ? unxml(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(xml)?.[1] ?? "") || null : null };
}

/** Every object under a prefix. Throws when the listing is incomplete, so quotas never undercount silently. */
export async function listPrefix(cfg: S3Config, prefix: string, maxPages = 20): Promise<S3Object[]> {
  const all: S3Object[] = []; let token: string | null = null;
  for (let page = 0; page < maxPages; page++) {
    const q: Record<string, string> = { "list-type": "2", prefix, "max-keys": "1000" };
    if (token) q["continuation-token"] = token;
    const r = await s3Fetch(cfg, "GET", "", q);
    if (!r.ok) { await r.body?.cancel(); throw new Error(`list ${r.status}`); }
    const parsed = parseListXml(await r.text()); all.push(...parsed.objects); token = parsed.next;
    if (!token) return all;
  }
  throw new Error("list too large");
}

export async function deleteKeys(cfg: S3Config, keys: string[]) {
  let failed = 0;
  for (let i = 0; i < keys.length; i += 8) await Promise.all(keys.slice(i, i + 8).map(async (key) => {
    try { const r = await s3Fetch(cfg, "DELETE", key); await r.body?.cancel(); if (!r.ok && r.status !== 404) failed++; } catch { failed++; }
  }));
  return failed;
}

export const userPrefix = (kind: HeavyKind, userId: string) => `${kind}/${userId}/`;
/** A key is usable only inside the caller's own folder of a known kind. */
export function ownedKey(key: unknown, userId: string): HeavyKind | null {
  if (typeof key !== "string" || key.length > 200) return null;
  const m = /^(videos|cassaforte|backups)\/([0-9a-f-]{36})\/[A-Za-z0-9._-]{1,120}$/.exec(key);
  return m && m[2] === userId ? (m[1] as HeavyKind) : null;
}
/** Upload rules: positive whole size within the account allowance, and a content type fitting the kind. */
export function uploadRule(kind: HeavyKind, size: number, contentType: string, usedBytes: number): { ok: true; contentType: string } | { ok: false; error: "size" | "quota" | "type" } {
  if (!Number.isSafeInteger(size) || size <= 0) return { ok: false, error: "size" };
  if (usedBytes + size > HEAVY_LIMITS[kind]) return { ok: false, error: "quota" };
  if (kind !== "videos") return { ok: true, contentType: "application/octet-stream" };
  const type = contentType.split(";")[0].trim().toLowerCase();
  return /^video\/[a-z0-9.+-]{1,40}$/.test(type) ? { ok: true, contentType: type } : { ok: false, error: "type" };
}

export function hetznerConfig(get: (name: string) => string | undefined): S3Config | null {
  const cfg = { accessKey: get("HETZNER_S3_ACCESS_KEY"), secretKey: get("HETZNER_S3_SECRET_KEY"), endpoint: get("HETZNER_S3_ENDPOINT")?.replace(/\/+$/, ""), bucket: get("HETZNER_S3_BUCKET"), region: get("HETZNER_S3_REGION") };
  if (!cfg.accessKey || !cfg.secretKey || !cfg.bucket || !cfg.region || !/^https:\/\/[a-z0-9.-]+$/i.test(cfg.endpoint ?? "")) return null;
  return cfg as S3Config;
}

/** Removes every heavy file of an account (used when the account is deleted). */
export async function purgeUserObjects(cfg: S3Config, userId: string) {
  let failed = 0;
  for (const kind of HEAVY_KINDS) failed += await deleteKeys(cfg, (await listPrefix(cfg, userPrefix(kind, userId))).map((o) => o.key));
  return failed;
}
