// IDrive e2 S3-Compatible Storage Edge Function
// STATUS: INACTIVE — infrastructure only, not yet connected to the app.
// Requires secrets: IDRIVE_E2_ACCESS_KEY, IDRIVE_E2_SECRET_KEY, IDRIVE_E2_ENDPOINT, IDRIVE_E2_BUCKET
//
// IDrive e2 uses S3-compatible API, so we use raw AWS Signature V4 signing.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─── Helpers for AWS Signature V4 ───

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, message: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key instanceof ArrayBuffer ? key : key.buffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
}

async function sha256(data: string | Uint8Array): Promise<string> {
  const encoded = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const hash = await crypto.subtle.digest("SHA-256", encoded);
  return toHex(hash);
}

async function getSignatureKey(
  secretKey: string,
  dateStamp: string,
  region: string,
  service: string
): Promise<ArrayBuffer> {
  const kDate = await hmacSha256(new TextEncoder().encode("AWS4" + secretKey), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function getAmzDate(): { amzDate: string; dateStamp: string } {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dateStamp = amzDate.substring(0, 8);
  return { amzDate, dateStamp };
}

async function signS3Request(
  method: string,
  path: string,
  queryString: string,
  headers: Record<string, string>,
  payload: string | Uint8Array,
  accessKey: string,
  secretKey: string,
  endpoint: string,
  region: string = "us-east-1"
) {
  const { amzDate, dateStamp } = getAmzDate();
  const host = new URL(endpoint).host;

  headers["host"] = host;
  headers["x-amz-date"] = amzDate;
  headers["x-amz-content-sha256"] = await sha256(payload);

  const signedHeaderKeys = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((k) => `${k}:${headers[k]}\n`)
    .join("");

  const canonicalRequest = [
    method,
    path,
    queryString,
    canonicalHeaders,
    signedHeaderKeys,
    headers["x-amz-content-sha256"],
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256(canonicalRequest),
  ].join("\n");

  const signingKey = await getSignatureKey(secretKey, dateStamp, region, "s3");
  const signature = toHex(await hmacSha256(signingKey, stringToSign));

  headers["Authorization"] =
    `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaderKeys}, Signature=${signature}`;

  return headers;
}

// ─── Supported Operations ───

type Action = "list" | "upload" | "download" | "delete" | "presign";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // IDrive e2 credentials
    const accessKey = Deno.env.get("IDRIVE_E2_ACCESS_KEY");
    const secretKey = Deno.env.get("IDRIVE_E2_SECRET_KEY");
    const endpoint = Deno.env.get("IDRIVE_E2_ENDPOINT");
    const bucket = Deno.env.get("IDRIVE_E2_BUCKET");

    if (!accessKey || !secretKey || !endpoint || !bucket) {
      return new Response(
        JSON.stringify({
          error: "IDrive e2 not configured",
          message: "Storage service is not yet active. API keys are required.",
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.json();
    const action: Action = body.action;

    switch (action) {
      case "list": {
        const prefix = typeof body.prefix === "string" && body.prefix.startsWith(`${user.id}/`) && !body.prefix.includes("..") ? body.prefix : `${user.id}/`;
        const path = `/${bucket}`;
        const qs = `list-type=2&prefix=${encodeURIComponent(prefix)}&max-keys=100`;
        const headers = await signS3Request("GET", path, qs, {}, "", accessKey, secretKey, endpoint);

        const res = await fetch(`${endpoint}${path}?${qs}`, { method: "GET", headers });
        const xml = await res.text();

        return new Response(JSON.stringify({ ok: true, xml }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "upload": {
        const { key, contentType, data: b64Data } = body;
        if (!key || !b64Data) {
          return new Response(JSON.stringify({ error: "Missing key or data" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const ALLOWED_TYPES = /^(image\/(jpeg|png|webp|gif|heic)|video\/(mp4|quicktime|webm)|audio\/(mpeg|mp4|wav|webm|ogg)|application\/(pdf|json|octet-stream)|text\/plain)$/;
        const MAX_BYTES = 100 * 1024 * 1024;
        if (typeof key !== "string" || key.includes("..") || key.length > 512 || typeof b64Data !== "string") {
          return new Response(JSON.stringify({ error: "Invalid key" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        if (contentType && !ALLOWED_TYPES.test(String(contentType))) {
          return new Response(JSON.stringify({ error: "File type not allowed" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        if (b64Data.length * 0.75 > MAX_BYTES) {
          return new Response(JSON.stringify({ error: "File too large" }), { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const objectKey = `${user.id}/${key.replace(/^\/+/, "")}`;
        const path = `/${bucket}/${objectKey}`;
        const binaryData = Uint8Array.from(atob(b64Data), (c) => c.charCodeAt(0));

        const reqHeaders: Record<string, string> = {
          "content-type": contentType || "application/octet-stream",
        };

        const signedHeaders = await signS3Request("PUT", path, "", reqHeaders, binaryData, accessKey, secretKey, endpoint);

        const res = await fetch(`${endpoint}${path}`, {
          method: "PUT",
          headers: signedHeaders,
          body: binaryData,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Upload failed: ${res.status} - ${errText}`);
        }

        return new Response(JSON.stringify({ ok: true, key: objectKey }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "download": {
        const { key } = body;
        if (!key) {
          return new Response(JSON.stringify({ error: "Missing key" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (typeof key !== "string" || key.includes("..") || key.length > 512) {
          return new Response(JSON.stringify({ error: "Invalid key" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const objectKey = key.startsWith(`${user.id}/`) ? key : `${user.id}/${key.replace(/^\/+/, "")}`;
        const path = `/${bucket}/${objectKey}`;

        const signedHeaders = await signS3Request("GET", path, "", {}, "", accessKey, secretKey, endpoint);

        const res = await fetch(`${endpoint}${path}`, {
          method: "GET",
          headers: signedHeaders,
        });

        if (!res.ok) {
          throw new Error(`Download failed: ${res.status}`);
        }

        const arrayBuf = await res.arrayBuffer();
        const b64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuf)));

        return new Response(
          JSON.stringify({
            ok: true,
            key: objectKey,
            data: b64,
            contentType: res.headers.get("content-type"),
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "delete": {
        const { key } = body;
        if (!key) {
          return new Response(JSON.stringify({ error: "Missing key" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        if (typeof key !== "string" || key.includes("..") || key.length > 512) {
          return new Response(JSON.stringify({ error: "Invalid key" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const objectKey = key.startsWith(`${user.id}/`) ? key : `${user.id}/${key.replace(/^\/+/, "")}`;
        const path = `/${bucket}/${objectKey}`;

        const signedHeaders = await signS3Request("DELETE", path, "", {}, "", accessKey, secretKey, endpoint);

        const res = await fetch(`${endpoint}${path}`, {
          method: "DELETE",
          headers: signedHeaders,
        });

        return new Response(JSON.stringify({ ok: true, deleted: objectKey }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (err: unknown) {
    console.error("IDrive e2 error:", err);
    const msg = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
