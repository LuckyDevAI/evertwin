import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// AES-GCM decrypt helper
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

async function decryptText(encoded: string, keyHex: string): Promise<string> {
  if (!encoded) return "";
  try {
    const combined = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const keyData = hexToBytes(keyHex.padEnd(64, "0").substring(0, 64));
    const key = await crypto.subtle.importKey("raw", keyData, "AES-GCM", false, ["decrypt"]);
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    return new TextDecoder().decode(decrypted);
  } catch {
    // Fallback: return as-is (legacy unencrypted data)
    return encoded;
  }
}

// SSRF protection: reject private/loopback/link-local hosts
function isSafeUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "" || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return false;
    const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (m) {
      const [a, b] = [parseInt(m[1]), parseInt(m[2])];
      if (a === 10 || a === 127 || a === 0) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 100 && b >= 64 && b <= 127) return false;
      if (a >= 224) return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Simple iCal parser
function parseICalEvents(icalText: string) {
  const events: any[] = [];
  const lines = icalText.replace(/\r\n /g, "").replace(/\r/g, "").split("\n");
  let current: Record<string, string> | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
    } else if (line === "END:VEVENT" && current) {
      events.push({
        summary: current["SUMMARY"] || "Senza titolo",
        dtstart: parseICalDate(current["DTSTART"] || ""),
        dtend: parseICalDate(current["DTEND"] || ""),
        location: current["LOCATION"] || null,
        description: (current["DESCRIPTION"] || "").substring(0, 500),
        uid: current["UID"] || "",
      });
      current = null;
    } else if (current) {
      const colonIdx = line.indexOf(":");
      if (colonIdx > 0) {
        // Handle properties with parameters like DTSTART;TZID=...:20250101T120000
        let key = line.substring(0, colonIdx);
        const value = line.substring(colonIdx + 1);
        // Strip parameters
        const semiIdx = key.indexOf(";");
        if (semiIdx > 0) key = key.substring(0, semiIdx);
        current[key] = value;
      }
    }
  }

  return events;
}

function parseICalDate(val: string): string | null {
  if (!val) return null;
  // Handle formats: 20250101T120000Z, 20250101T120000, 20250101
  const clean = val.replace(/[^0-9T]/g, "");
  if (clean.length >= 8) {
    const y = clean.substring(0, 4);
    const m = clean.substring(4, 6);
    const d = clean.substring(6, 8);
    if (clean.length >= 15) {
      const h = clean.substring(9, 11);
      const mi = clean.substring(11, 13);
      return `${y}-${m}-${d}T${h}:${mi}:00`;
    }
    return `${y}-${m}-${d}`;
  }
  return val;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Autenticazione richiesta" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Non autenticato" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json();
    const { connectionId, calendarUrl, username, password } = body;
    const cryptoKey = Deno.env.get("CALENDAR_CRYPTO_KEY") || "";

    // Determine which URL and credentials to use
    let url = calendarUrl;
    let user_ = username;
    let pass_ = password;

    if (connectionId) {
      // Fetch from stored connection
      const { data: conn, error } = await supabase
        .from("calendar_connections")
        .select("*")
        .eq("id", connectionId)
        .eq("user_id", user.id)
        .single();
      if (error || !conn) {
        return new Response(JSON.stringify({ error: "Connessione non trovata" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      url = conn.calendar_url;
      // Decrypt stored credentials
      user_ = conn.username ? await decryptText(conn.username, cryptoKey) : null;
      pass_ = conn.password ? await decryptText(conn.password, cryptoKey) : null;
    }

    if (!url) {
      return new Response(JSON.stringify({ error: "URL calendario mancante" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate URL
    try {
      const parsed = new URL(url);
      if (!["http:", "https:", "webcal:"].includes(parsed.protocol)) {
        throw new Error("Protocollo non supportato");
      }
      // Convert webcal to https
      if (parsed.protocol === "webcal:") {
        url = url.replace("webcal://", "https://");
      }
    } catch {
      return new Response(JSON.stringify({ error: "URL non valido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SSRF protection — block private/loopback/cloud-metadata destinations
    if (!isSafeUrl(url)) {
      return new Response(JSON.stringify({ error: "URL calendario non consentito" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch the iCal feed
    const fetchHeaders: Record<string, string> = {
      "Accept": "text/calendar, text/plain, */*",
      "User-Agent": "EternyTwin-Calendar/1.0",
    };

    if (user_ && pass_) {
      fetchHeaders["Authorization"] = "Basic " + btoa(`${user_}:${pass_}`);
    }

    // SSRF-safe redirect handling: follow up to 5 redirects, but re-validate each Location
    let currentUrl = url;
    let calResponse: Response | null = null;
    for (let hop = 0; hop < 6; hop++) {
      calResponse = await fetch(currentUrl, {
        headers: fetchHeaders,
        redirect: "manual",
      });
      if (calResponse.status >= 300 && calResponse.status < 400) {
        const loc = calResponse.headers.get("location");
        if (!loc) break;
        const nextUrl = new URL(loc, currentUrl).toString();
        if (!isSafeUrl(nextUrl)) {
          return new Response(JSON.stringify({ error: "Redirect verso URL non consentito" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        currentUrl = nextUrl;
        continue;
      }
      break;
    }
    if (!calResponse) {
      return new Response(JSON.stringify({ error: "Errore nel recupero del calendario" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!calResponse.ok) {
      const status = calResponse.status;
      if (status === 401 || status === 403) {
        return new Response(JSON.stringify({ error: "Credenziali non valide o accesso negato" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: `Errore nel recupero del calendario (${status})` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const icalText = await calResponse.text();
    const events = parseICalEvents(icalText);

    // Sort by date, show future and recent events
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const filtered = events
      .filter(e => {
        if (!e.dtstart) return false;
        const d = new Date(e.dtstart);
        return d >= thirtyDaysAgo;
      })
      .sort((a, b) => new Date(a.dtstart).getTime() - new Date(b.dtstart).getTime())
      .slice(0, 100);

    // Update last_synced_at if using stored connection
    if (connectionId) {
      await supabase
        .from("calendar_connections")
        .update({ last_synced_at: new Date().toISOString() })
        .eq("id", connectionId);
    }

    return new Response(JSON.stringify({ events: filtered, total: events.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Errore sconosciuto";
    console.error("calendar-fetch error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
