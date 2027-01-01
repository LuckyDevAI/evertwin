import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deviceVoiceResponse } from '../../supabase/functions/_shared/elevenlabs-access';

// Exercise the actual deployed handler with isolated auth/storage/provider fixtures.
function handler(fetcher: typeof fetch) {
  const usage = vi.fn().mockResolvedValue({ error: null });
  const sampleQuery = {
    select: () => sampleQuery, eq: () => sampleQuery, in: () => sampleQuery,
    order: () => sampleQuery, limit: () => sampleQuery,
    maybeSingle: async () => ({ data: null }),
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: 'fixture-account' } } }) },
    from: (table: string) => table === 'openvoice_usage' ? { insert: usage } : sampleQuery,
  };
  const source = readFileSync('supabase/functions/openvoice-tts/index.ts', 'utf8')
    .replace(/^import .*;\n/gm, '');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  let callback: ((req: Request) => Promise<Response>) | undefined;
  new Function('serve', 'createClient', 'Deno', 'fetch', 'corsHeaders', 'z', 'hasElevenLabsAccess', 'deviceVoiceResponse', compiled)(
    (fn: typeof callback) => { callback = fn; }, () => client,
    { env: { get: (key: string) => key === 'OPENVOICE_API_URL' ? 'https://voice.fixture/tts' : 'fixture-value' } },
    fetcher, { 'Access-Control-Allow-Origin': '*' }, z, async () => true, deviceVoiceResponse,
  );
  if (!callback) throw new Error('Handler not registered');
  return { call: callback, usage };
}
const request = () => new Request('https://edge.fixture/tts', {
  method: 'POST', headers: { Authorization: 'Bearer fixture-token', 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'Ciao, sono il tuo gemello digitale.' }),
});

beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('openvoice-tts — annullamento della richiesta Modal', () => {
  it('restituisce un timeout riconoscibile, non un errore interno 500', async () => {
    const fetcher = vi.fn().mockRejectedValue(new DOMException('The signal has been aborted', 'AbortError'));
    const { call, usage } = handler(fetcher);
    const response = await call(request());
    expect(response.status).toBe(504);
    expect(await response.json()).toMatchObject({ error: 'openvoice_timeout' });
    expect(usage).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'fixture-account', success: false }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('conserva il limite di attesa anche dopo gli header, fino a tutto l’audio', async () => {
    const fetcher = vi.fn().mockImplementation(async (_url, options) => ({
      ok: true, status: 200, headers: new Headers({ 'Content-Type': 'audio/wav' }),
      arrayBuffer: () => new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
      }),
    }));
    const { call, usage } = handler(fetcher);
    let completed = false;
    const pending = call(request()).then(response => { completed = true; return response; });
    await vi.advanceTimersByTimeAsync(140_000);
    expect(completed).toBe(true);
    expect((await pending).status).toBe(504);
    expect(usage).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
  });

  it('non restituisce dettagli riservati del fornitore', async () => {
    const { call } = handler(vi.fn().mockResolvedValue(new Response('signed url and private provider details', { status: 500 })));
    const response = await call(request());
    expect(await response.text()).not.toContain('private provider details');
  });
  it('Telfy senza campione non invia sintesi GPU né usa una voce standard', async () => {
    const fetcher = vi.fn();
    const { call, usage } = handler(fetcher);
    const response = await call(new Request('https://edge.fixture/tts', { method: 'POST', headers: { Authorization: 'Bearer fixture' }, body: JSON.stringify({ text: 'Ciao gemello.', requireReference: true }) }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: 'voice_reference_required' });
    expect(fetcher).not.toHaveBeenCalled();
    expect(usage).not.toHaveBeenCalled();
  });

  it('restituisce l’audio completo e registra il successo', async () => {
    const { call, usage } = handler(vi.fn().mockResolvedValue(new Response(new Uint8Array([82, 73, 70, 70]), { headers: { 'Content-Type': 'audio/wav' } })));
    const response = await call(request());
    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([82, 73, 70, 70]));
    expect(response.headers.get('X-Voice-Cloned')).toBe('false');
    expect(usage).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    expect(vi.getTimerCount()).toBe(0);
  });
});