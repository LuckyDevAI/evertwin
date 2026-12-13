import { afterEach, describe, expect, it, vi } from 'vitest';
import { telfyModalAudio, useTelfyModal, TELFY_MODAL_OWNER_ACCOUNT } from '../../supabase/functions/_shared/telfy-modal';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('Prova Modal Telfy', () => {
  it('è spenta: Telfy usa Fish Audio per admin e titolare, mai Modal', () => {
    expect(useTelfyModal('telfy', true)).toBe(false);
    expect(useTelfyModal('telfy', false)).toBe(false);
    expect(useTelfyModal('self', true)).toBe(false);
    expect(useTelfyModal(undefined, true)).toBe(false);
    expect(useTelfyModal('telfy', false, TELFY_MODAL_OWNER_ACCOUNT)).toBe(false);
    expect(useTelfyModal('telfy', false, 'other-account')).toBe(false);
  });
  it('legge tutti i blocchi senza troncare, richiede il campione privato', async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response(new Uint8Array([1,2]), { headers: { 'X-Voice-Cloned': 'true' } }));
    vi.stubGlobal('fetch', fetcher);
    const text = Array(350).fill('promemoria').join(' ');
    const audio = await telfyModalAudio(text, 'https://cloud.fixture', 'Bearer fixture', 'fixture');
    expect(fetcher.mock.calls.map(c => JSON.parse(c[1].body).text).join(' ')).toBe(text);
    expect(fetcher.mock.calls.every(c => JSON.parse(c[1].body).requireReference === true)).toBe(true);
    expect(audio.audioSegments.length).toBeGreaterThan(1);
    expect(audio.isClonedVoice).toBe(true);
    expect(audio.provider).toBe('modal');
  });
  it('un errore non ripete e non chiama altri fornitori', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('private', { status: 402 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(telfyModalAudio('Ciao', 'https://cloud.fixture', 'Bearer fixture', 'fixture')).rejects.toThrow('modal_speech_unavailable');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('la scadenza comprende il download completo', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (_url, options) => ({ ok: true, headers: new Headers(), arrayBuffer: () => new Promise((_r,reject) => options.signal.addEventListener('abort', () => reject(new Error('timeout')))) })));
    const promise = telfyModalAudio('Ciao', 'https://cloud.fixture', 'Bearer fixture', 'fixture');
    const checked = expect(promise).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(145_000); await checked;
    expect(vi.getTimerCount()).toBe(0);
  });
});