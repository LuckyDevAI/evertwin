import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { APICallError, NoObjectGeneratedError } from 'npm:ai@6';
import { safeEqual } from '../_shared/safe-equal.ts';
import { normalizeTelfyText, validTelfyText, telfySourceHash, safeTelfyOriginal } from '../_shared/telfy-catalog.ts';
import { createTelfyOriginals } from '../_shared/telfy-gateway/responses.ts';
import { pauseTelfyCatalog } from '../_shared/telfy-catalog-errors.ts';
import initialJokes from '../_shared/telfy-initial-originals.json' with { type: 'json' };

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const input = z.object({ action: z.enum(['run', 'resume', 'seed']).default('run') }).strict();

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Metodo non consentito' }, 405);
  const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json({ error: 'Servizio non disponibile' }, 503);
  const db = createClient(url, key);
  let owner = false;
  const secret = req.headers.get('x-telfy-catalog-secret');
  const { data: config, error: configError } = await db.from('telfy_catalog_config').select('*').eq('id', 1).single();
  if (configError || !config) return json({ error: 'Catalogo non configurato' }, 503);
  if (!secret || !safeEqual(secret, config.token)) {
    const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
    if (!token) return json({ error: 'Accesso richiesto' }, 401);
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user) return json({ error: 'Accesso richiesto' }, 401);
    const { data: role } = await db.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle();
    if (!role) return json({ error: 'Solo amministratori' }, 403);
    owner = true;
  }
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Richiesta non valida' }, 400);
  if (parsed.data.action === 'seed') {
    const rows = await Promise.all(initialJokes.map(async joke => {
      const text = normalizeTelfyText(joke.text);
      if (!validTelfyText(text) || !safeTelfyOriginal(text)) throw new Error('Catalogo iniziale non valido');
      return { text, kind: joke.kind, language: 'it', source: 'Contenuto originale Telfy', origin: 'original', source_hash: await telfySourceHash(text), catalog_period: 'initial' };
    }));
    const { data: saved, error } = await db.from('telfy_jokes').upsert(rows, { onConflict: 'source_hash', ignoreDuplicates: true }).select('id');
    if (error) return json({ error: 'Catalogo iniziale non salvato' }, 500);
    return json({ success: true, added: saved?.length ?? 0 });
  }
  const resume = owner && parsed.data.action === 'resume';
  if (!config.enabled || (config.paused && !resume)) return json({ paused: true, error: config.pause_reason ?? 'Aggiornamento sospeso' }, 409);
  const now = new Date();
  const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const { data: lease, error: claimError } = await db.rpc('telfy_catalog_claim', { _period: period, _resume: resume });
  if (claimError) return json({ error: 'Aggiornamento non disponibile' }, 500);
  if (!lease) return json({ skipped: true, period });
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) {
    await db.rpc('telfy_catalog_fail', { _period: period, _lease: lease, _reason: 'Lovable AI non configurata', _pause: true });
    return json({ error: 'Lovable AI non configurata' }, 503);
  }
  const stream = new ReadableStream({
    async start(controller) {
      const encode = (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        encode('progress', { period, status: 'processing' });
        const { data: existing, error } = await db.from('telfy_jokes').select('text').eq('language', 'it').order('id', { ascending: false }).limit(150);
        if (error) throw new Error('Catalogo non leggibile');
        const { result, tracking } = createTelfyOriginals(req, apiKey, (existing ?? []).map(j => j.text));
        let lastProgress = 0;
        for await (const part of result.fullStream) {
          if (part.type === 'error') throw part.error;
          if ((part.type === 'text-delta' || part.type === 'reasoning-delta') && Date.now() - lastProgress >= 3000) {
            encode('progress', { status: 'writing' }); lastProgress = Date.now();
          }
        }
        const output = await result.output;
        if (!output?.jokes.length) {
          await db.rpc('telfy_catalog_fail', { _period: period, _lease: lease, _reason: 'Lovable AI non ha restituito contenuti', _pause: true });
          encode('error', { status: 422, error: 'Lovable AI non ha restituito contenuti', paused: true }); return;
        }
        const items: Array<{ text: string; kind: string; source_hash: string }> = [];
        const hashes = new Set<string>();
        let rejected = 0;
        for (const joke of output.jokes.slice(0, 30)) {
          const text = normalizeTelfyText(joke.text);
          const hash = await telfySourceHash(text);
          if (!validTelfyText(text) || !safeTelfyOriginal(text) || hashes.has(hash)) { rejected++; continue; }
          hashes.add(hash); items.push({ text, kind: joke.kind, source_hash: hash });
        }
        if (!items.length) {
          await db.rpc('telfy_catalog_fail', { _period: period, _lease: lease, _reason: 'Nessuna battuta ha superato i controlli', _pause: true });
          encode('error', { status: 422, error: 'Nessuna battuta ha superato i controlli', paused: true }); return;
        }
        const { data: added, error: saveError } = await db.rpc('telfy_catalog_finish', { _period: period, _lease: lease, _items: items, _rejected: rejected });
        if (saveError) throw new Error('Nuove battute non salvate');
        if (!added) {
          encode('error', { status: 422, error: 'Nessuna nuova battuta: contenuti già presenti', paused: true }); return;
        }
        encode('complete', { success: true, period, added, rejected, runId: tracking.getRunId() });
      } catch (error) {
        const status = APICallError.isInstance(error) ? error.statusCode ?? 500 : 500;
        const refused = NoObjectGeneratedError.isInstance(error);
        let message = error instanceof Error ? error.message : 'Aggiornamento non riuscito';
        if (APICallError.isInstance(error) && error.responseBody) {
          try { const body = JSON.parse(error.responseBody); message = body.message ?? body.error?.message ?? message; } catch { /* Keep the safe SDK error. */ }
        }
        message = message.slice(0, 500);
        // No retries, model switches or probes on refusals/denials; an owner must explicitly resume.
        const pause = pauseTelfyCatalog(status, refused);
        await db.rpc('telfy_catalog_fail', { _period: period, _lease: lease, _reason: message, _pause: pause });
        encode('error', { status, error: message, paused: pause });
      } finally { controller.close(); }
    },
  });
  return new Response(stream, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
});