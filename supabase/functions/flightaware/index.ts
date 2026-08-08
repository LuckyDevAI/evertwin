import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const PROVIDER = 'flightaware';
const AERO = 'https://aeroapi.flightaware.com/aeroapi';

function admin() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
}

async function cryptoKey(): Promise<CryptoKey> {
  const raw = Deno.env.get('USER_API_KEY_SECRET');
  if (!raw) throw new Error('USER_API_KEY_SECRET missing');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function encrypt(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(), new TextEncoder().encode(plain)),
  );
  const buf = new Uint8Array(iv.length + ct.length);
  buf.set(iv);
  buf.set(ct, iv.length);
  return btoa(String.fromCharCode(...buf));
}

async function decrypt(stored: string): Promise<string> {
  const buf = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: buf.subarray(0, 12) },
    await cryptoKey(),
    buf.subarray(12),
  );
  return new TextDecoder().decode(plain);
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function getUserId(req: Request): Promise<string | null> {
  const auth = req.headers.get('Authorization');
  if (!auth) return null;
  const { data, error } = await admin().auth.getUser(auth.replace('Bearer ', ''));
  if (error || !data.user) return null;
  return data.user.id;
}

async function aero(apiKey: string, path: string) {
  const res = await fetch(`${AERO}${path}`, { headers: { 'x-apikey': apiKey } });
  const text = await res.text();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('INVALID_KEY');
    if (res.status === 429) throw new Error('QUOTA');
    throw new Error(`AeroAPI ${res.status}: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const userId = await getUserId(req);
    if (!userId) return json({ error: 'Non autenticato' }, 401);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? '');

    const db = admin();

    if (action === 'has_key') {
      const { data } = await db.from('user_api_keys')
        .select('id').eq('user_id', userId).eq('provider', PROVIDER).maybeSingle();
      return json({ connected: !!data });
    }

    if (action === 'save_key') {
      const key = String(body.api_key ?? '').trim();
      if (key.length < 10 || key.length > 500) return json({ error: 'Chiave non valida' }, 400);
      // Validazione contro AeroAPI prima di salvare
      try {
        await aero(key, '/airports/KSFO');
      } catch (e) {
        const msg = (e as Error).message;
        if (msg === 'INVALID_KEY') return json({ error: 'Chiave rifiutata da FlightAware' }, 400);
        if (msg !== 'QUOTA') return json({ error: 'Impossibile verificare la chiave' }, 400);
      }
      const { error } = await db.from('user_api_keys').upsert({
        user_id: userId,
        provider: PROVIDER,
        key_ciphertext: await encrypt(key),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,provider' });
      if (error) throw error;
      return json({ connected: true });
    }

    if (action === 'delete_key') {
      const { error } = await db.from('user_api_keys')
        .delete().eq('user_id', userId).eq('provider', PROVIDER);
      if (error) throw error;
      return json({ connected: false });
    }

    if (action === 'flight_search' || action === 'airport_board') {
      const { data, error } = await db.from('user_api_keys')
        .select('key_ciphertext').eq('user_id', userId).eq('provider', PROVIDER).maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: 'NO_KEY' }, 400);
      const apiKey = await decrypt(data.key_ciphertext);

      try {
        if (action === 'flight_search') {
          const ident = String(body.ident ?? '').trim().toUpperCase();
          if (!/^[A-Z0-9]{2,10}$/.test(ident)) return json({ error: 'Numero volo non valido' }, 400);
          const result = await aero(apiKey, `/flights/${encodeURIComponent(ident)}?max_pages=1`);
          return json({ flights: result.flights ?? [] });
        }
        const code = String(body.airport ?? '').trim().toUpperCase();
        if (!/^[A-Z0-9]{3,4}$/.test(code)) return json({ error: 'Codice aeroporto non valido' }, 400);
        const type = body.board === 'arrivals' ? 'arrivals' : 'departures';
        const result = await aero(apiKey, `/airports/${encodeURIComponent(code)}/flights/${type}?max_pages=1`);
        return json({ flights: result[type] ?? [], board: type });
      } catch (e) {
        const msg = (e as Error).message;
        if (msg === 'INVALID_KEY') return json({ error: 'Chiave FlightAware non valida o scaduta' }, 401);
        if (msg === 'QUOTA') return json({ error: 'Quota AeroAPI esaurita per questo mese' }, 429);
        throw e;
      }
    }

    return json({ error: 'Azione non riconosciuta' }, 400);
  } catch (e) {
    console.error('flightaware error', e);
    return json({ error: (e as Error).message ?? 'Errore interno' }, 500);
  }
});
