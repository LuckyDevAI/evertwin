import type { CibusProduct, ProductHit } from "./cibus";

export interface CachedFood {
  key: string;
  userId: string;
  hit: ProductHit;
  product?: CibusProduct;
  image?: Blob;
  savedAt: number;
  productSavedAt?: number;
}
const DB = "SpesaSmartProducts";
const STORE = "products";
const LIMIT = 200;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: "key" });
      store.createIndex("userId", "userId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const keyFor = (userId: string, code: string) => JSON.stringify([userId, code]);

export async function readCachedFoods(userId: string): Promise<CachedFood[]> {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE).objectStore(STORE).index("userId").getAll(userId);
      req.onsuccess = () => resolve((req.result as CachedFood[]).sort((a, b) => b.savedAt - a.savedAt));
      req.onerror = () => reject(req.error);
    });
  } finally { db.close(); }
}

export async function cacheFoods(userId: string, hits: ProductHit[], product?: CibusProduct): Promise<void> {
  if (!userId || !hits.length) return;
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const req = store.index("userId").getAll(userId);
      req.onsuccess = () => {
        const entries = new Map<string, CachedFood>((req.result as CachedFood[]).map((row) => [row.hit.code, row]));
        for (const hit of hits) {
          const previous = entries.get(hit.code);
          entries.set(hit.code, { ...previous, key: keyFor(userId, hit.code), userId, hit, savedAt: Date.now(),
            ...(product?.ean === hit.code ? { product, productSavedAt: Date.now() } : {}) });
        }
        const sorted = [...entries.values()].sort((a, b) => b.savedAt - a.savedAt);
        sorted.forEach((entry, i) => i < LIMIT ? store.put(entry) : store.delete(entry.key));
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function cacheFoodImage(userId: string, code: string, url: string): Promise<void> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const image = await res.blob();
    if (!image.type.startsWith("image/") || image.size > 2_000_000) return;
    const db = await openDB();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        const req = store.get(keyFor(userId, code));
        req.onsuccess = () => { if (req.result) store.put({ ...req.result, image }); };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  } catch { /* Image is optional; product data stays available. */ }
}

export async function clearCachedFoods(userId: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const req = store.index("userId").openCursor(userId);
      req.onsuccess = () => { const cursor = req.result; if (cursor) { cursor.delete(); cursor.continue(); } };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function filterCachedFoods(entries: CachedFood[], query: string, category?: string): CachedFood[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return entries.filter(({ hit, product }) => {
    const text = normalize(`${hit.name} ${hit.brand} ${hit.code}`);
    return words.every((word) => text.includes(word)) && (!category || product?.categoryTags?.includes(`en:${category}`));
  });
}