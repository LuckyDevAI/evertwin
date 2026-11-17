import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpeechHandler } from '../../supabase/functions/openrouter-tts/handler';
import { openRouterSpeechBody, pcmToWav, speechChunks } from '../../supabase/functions/_shared/openrouter-speech';

const deps = {
  cors: { 'Access-Control-Allow-Origin': '*' }, apiKey: 'fixture', connectionKey: 'fixture',
  authenticate: vi.fn(), readBlock: vi.fn(), block: vi.fn(), clearBlock: vi.fn(), fetch: vi.fn(),
};
const request = (body: unknown = { text: 'Ciao!', mode: 'trial' }, token = true) => new Request('https://fixture.invalid', { method: 'POST', headers: token ? { Authorization: 'Bearer fixture' } : {}, body: JSON.stringify(body) });
beforeEach(() => {
  vi.resetAllMocks(); deps.authenticate.mockResolvedValue('user'); deps.readBlock.mockResolvedValue(false);
  deps.fetch.mockResolvedValue(new Response(new Uint8Array([0, 0, 1, 0]), { headers: { 'Content-Type': 'audio/pcm' } }));
});
describe('Prova voce protetta OpenRouter', () => {
  it('richiede una sessione prima di usare la chiave', async () => {
    expect((await createSpeechHandler(deps)(request(undefined, false))).status).toBe(401);
    expect(deps.fetch).not.toHaveBeenCalled();
  });
  it('la verifica connessione non sintetizza testo né rivela dati delle credenziali', async () => {
    deps.fetch.mockResolvedValue(new Response(JSON.stringify({ data: { label: 'private' } })));
    const response = await createSpeechHandler(deps)(request({ mode: 'status' }));
    expect(deps.fetch.mock.calls[0][0]).toContain('/api/v1/key');
    expect(deps.fetch.mock.calls[0][1].method).toBeUndefined();
    expect(await response.json()).toEqual({ configured: true });
  });
  it('non consente prove con sessione non valida', async () => {
    deps.authenticate.mockResolvedValue(null);
    expect((await createSpeechHandler(deps)(request())).status).toBe(401);
    expect(deps.fetch).not.toHaveBeenCalled();
  });
  it('rifiuta testo sopra le 190 parole prima della richiesta a pagamento', async () => {
    expect((await createSpeechHandler(deps)(request({ text: Array(191).fill('a').join(' '), mode: 'trial' }))).status).toBe(400);
    expect(deps.fetch).not.toHaveBeenCalled();
  });
  it('rifiuta blocchi oltre il budget senza tagliare il contenuto', async () => {
    expect((await createSpeechHandler(deps)(request({ text: 'a'.repeat(1201), mode: 'trial' }))).status).toBe(400);
    const text = 'È un promemoria. '.repeat(300);
    const chunks = speechChunks(text);
    expect(chunks.join('')).toBe(text);
    expect(chunks.every(c => Array.from(c).length <= 1200)).toBe(true);
  });
  it('inoltra il modello verificato con PCM e non istruzioni nel testo parlato', async () => {
    const response = await createSpeechHandler(deps)(request());
    expect(response.status).toBe(200);
    expect(JSON.parse(deps.fetch.mock.calls[0][1].body)).toEqual(openRouterSpeechBody('Ciao!'));
    expect(openRouterSpeechBody('Ciao!')).toMatchObject({ model: 'google/gemini-3.8-flash-lite-tts', voice: 'Orus', response_format: 'pcm', input: 'Ciao!' });
  });
  it('registra il rifiuto permanente senza ripetere richieste o esporre il corpo del fornitore', async () => {
    deps.fetch.mockResolvedValue(new Response('private provider response', { status: 403 }));
    const response = await createSpeechHandler(deps)(request());
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('private provider response');
    expect(deps.block).toHaveBeenCalledWith('user', 403);
    expect(deps.fetch).toHaveBeenCalledTimes(1);
  });
  it('le chiamate non riprovano un accesso bloccato', async () => {
    deps.readBlock.mockResolvedValue(true);
    expect((await createSpeechHandler(deps)(request({ text: 'Avviso', mode: 'telfy' }))).status).toBe(403);
    expect(deps.fetch).not.toHaveBeenCalled();
    expect(deps.readBlock).toHaveBeenCalledWith('user');
  });
  it('solo una nuova prova riuscita rimuove il blocco', async () => {
    deps.readBlock.mockResolvedValue(true);
    expect((await createSpeechHandler(deps)(request())).status).toBe(200);
    expect(deps.clearBlock).toHaveBeenCalledWith('user');
  });
  it('produce un WAV compatibile preservando tutti i campioni nell’ordine', async () => {
    const blob = pcmToWav([new Uint8Array([1, 0]).buffer, new Uint8Array([2, 0]).buffer]);
    const data = await new Promise<ArrayBuffer>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = reject; reader.readAsArrayBuffer(blob); });
    const view = new DataView(data);
    expect(view.getUint32(24, true)).toBe(24000);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint16(34, true)).toBe(16);
    expect([...new Uint8Array(data).slice(44)]).toEqual([1, 0, 2, 0]);
  });
});