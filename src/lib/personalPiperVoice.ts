import { supabase } from '@/integrations/supabase/client';
import { getUserId, PREF_KEYS } from '@/lib/userPreferences';
import { isPersonalVoiceManifest, isPiperConfig, type PersonalVoiceManifest } from './piper/rules';
import { readPersonalVoice, runtimeBinary, storePersonalVoice, type CachedPersonalVoice } from './piper/cache';
import phonemizerWasmAsset from '@/assets/voice-runtime/piper-phonemize.wasm.asset.json';
import phonemizerDataAsset from '@/assets/voice-runtime/piper-phonemize.data.asset.json';
import ortWasmAsset from '@/assets/voice-runtime/ort-wasm-simd.wasm.asset.json';

export interface PersonalVoiceStatus { name: string; saved: boolean; size: number }
const preparations = new Map<string, Promise<CachedPersonalVoice | null>>();

async function manifestFor(userId: string): Promise<PersonalVoiceManifest | null> {
  const cached = await readPersonalVoice(userId);
  if (navigator.onLine === false) return cached?.manifest ?? null;
  const { data, error } = await supabase.from('user_preferences').select('value')
    .eq('user_id', userId).eq('key', PREF_KEYS.personalPiperVoice).maybeSingle();
  if (error) return cached?.manifest ?? null;
  return isPersonalVoiceManifest(data?.value, userId) ? data.value : null;
}

export async function getPersonalVoiceStatus(): Promise<PersonalVoiceStatus | null> {
  const userId = await getUserId();
  if (!userId) return null;
  const manifest = await manifestFor(userId);
  if (!manifest || !isPersonalVoiceManifest(manifest, userId)) return null;
  const cached = await readPersonalVoice(userId);
  return { name: manifest.name, size: manifest.size, saved: cached?.manifest.sha256 === manifest.sha256 };
}

async function loadFor(userId: string): Promise<CachedPersonalVoice | null> {
  const manifest = await manifestFor(userId);
  if (!manifest || !isPersonalVoiceManifest(manifest, userId)) return null;
  const cached = await readPersonalVoice(userId);
  let voice = cached?.manifest.sha256 === manifest.sha256 ? cached : null;
  if (!voice) {
    const storage = supabase.storage.from('voice-samples');
    const [modelResult, configResult] = await Promise.all([
      storage.download(manifest.modelPath), storage.download(manifest.configPath),
    ]);
    if (modelResult.error || configResult.error || !modelResult.data || !configResult.data) {
      throw new Error('Collegati a internet per salvare la tua voce sul dispositivo');
    }
    const model = await modelResult.data.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', model);
    const hash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
    const config: unknown = JSON.parse(await configResult.data.text());
    if (hash !== manifest.sha256 || model.byteLength !== manifest.size || !isPiperConfig(config)) {
      throw new Error('I file della voce non sono completi o compatibili');
    }
    voice = { userId, manifest, model, config };
    if (await getUserId() !== userId) throw new Error('Account cambiato');
    await storePersonalVoice(voice);
  }
  await Promise.all([runtimeBinary(phonemizerWasmAsset.url), runtimeBinary(phonemizerDataAsset.url), runtimeBinary(ortWasmAsset.url)]);
  return voice;
}

export async function preparePersonalVoice(): Promise<CachedPersonalVoice | null> {
  const userId = await getUserId();
  if (!userId) return null;
  let promise = preparations.get(userId);
  if (!promise) {
    promise = loadFor(userId).finally(() => preparations.delete(userId));
    preparations.set(userId, promise);
  }
  return promise;
}

interface WorkerClient {
  userId: string; hash: string; worker: Worker; ready: Promise<void>;
  requests: Map<number, { resolve: (audio?: ArrayBuffer) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>;
}
let client: WorkerClient | null = null;
let sequence = 0;

function disposeClient() {
  if (!client) return;
  client.worker.terminate();
  client.requests.forEach(request => { clearTimeout(request.timer); request.reject(new Error('Lettura interrotta')); });
  client.requests.clear();
  client = null;
}
supabase.auth.onAuthStateChange((_event, session) => {
  if (client && session?.user.id !== client.userId) disposeClient();
});

function request(c: WorkerClient, message: object): Promise<ArrayBuffer | undefined> {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { disposeClient(); reject(new Error('La lettura ha impiegato troppo tempo')); }, 180_000);
    c.requests.set(id, { resolve, reject, timer });
    c.worker.postMessage({ ...message, id });
  });
}

async function workerFor(voice: CachedPersonalVoice): Promise<WorkerClient> {
  if (client?.userId === voice.userId && client.hash === voice.manifest.sha256) { await client.ready; return client; }
  disposeClient();
  const worker = new Worker(new URL('./piper/worker.ts', import.meta.url), { type: 'module' });
  const c: WorkerClient = { userId: voice.userId, hash: voice.manifest.sha256, worker, requests: new Map(), ready: Promise.resolve() };
  client = c;
  worker.onmessage = event => {
    const pending = c.requests.get(event.data.id);
    if (!pending) return;
    clearTimeout(pending.timer); c.requests.delete(event.data.id);
    if (event.data.error) pending.reject(new Error(event.data.error)); else pending.resolve(event.data.audio);
  };
  worker.onerror = () => { if (client === c) disposeClient(); };
  c.ready = (async () => {
    const [phonemizerWasm, phonemizerData, ortWasm] = await Promise.all([
      runtimeBinary(phonemizerWasmAsset.url), runtimeBinary(phonemizerDataAsset.url), runtimeBinary(ortWasmAsset.url),
    ]);
    await request(c, { type: 'load', model: voice.model, config: voice.config, phonemizerWasm, phonemizerData, ortWasm });
  })();
  try { await c.ready; } catch (error) { if (client === c) disposeClient(); throw error; }
  return c;
}

/** Personal neural clone: no pitch/EQ transformation and no cloud synthesis. */
export async function synthesizePersonalVoice(text: string): Promise<Blob | null> {
  const clean = text.trim();
  if (!clean) throw new Error('Nessun testo da leggere');
  const voice = await preparePersonalVoice();
  if (!voice) return null;
  const c = await workerFor(voice);
  if (await getUserId() !== c.userId) throw new Error('Account cambiato');
  const audio = await request(c, { type: 'speak', text: clean });
  if (!audio || await getUserId() !== c.userId) throw new Error('Lettura interrotta');
  return new Blob([audio], { type: 'audio/wav' });
}