import type { PersonalVoiceManifest, PiperConfig } from './rules';

export interface CachedPersonalVoice {
  userId: string;
  manifest: PersonalVoiceManifest;
  model: ArrayBuffer;
  config: PiperConfig;
}

async function withCache<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('PersonalPiperVoice', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('voices', { keyPath: 'userId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('voices', mode);
    const request = action(tx.objectStore('voices'));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export async function readPersonalVoice(userId: string): Promise<CachedPersonalVoice | null> {
  return (await withCache<CachedPersonalVoice | undefined>('readonly', store => store.get(userId))) ?? null;
}
export async function storePersonalVoice(voice: CachedPersonalVoice): Promise<void> {
  await withCache('readwrite', store => store.put(voice));
}

/** Public runtime binaries only. Private models never enter a shared HTTP cache. */
export async function runtimeBinary(url: string): Promise<ArrayBuffer> {
  const cache = await caches.open('piper-public-runtime-v1');
  const saved = await cache.match(url);
  if (saved) return saved.arrayBuffer();
  const response = await fetch(url);
  if (!response.ok) throw new Error('Impossibile scaricare il lettore vocale');
  if (response.headers.get('Content-Type')?.includes('text/html')) {
    throw new Error('Il lettore vocale non è ancora disponibile in questa anteprima');
  }
  await cache.put(url, response.clone());
  return response.arrayBuffer();
}