// src/utils/voiceProfileStore.ts
// IndexedDB-based persistence for VoiceProfile objects — no external deps

import type { VoiceProfile } from "./voiceAnalyzer";

const DB_NAME    = "VoiceCloneDB";
const DB_VERSION = 1;
const STORE_NAME = "voice_profiles";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("name",      "name",      { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDB().then(
    db => new Promise<T>((resolve, reject) => {
      const tx    = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      const req   = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
      tx.oncomplete = () => db.close();
    }),
  );
}

// ─── Serialisable profile (without Blob, stored as ArrayBuffer) ──────────────

type StoredProfile = Omit<VoiceProfile, "audioBlob"> & { audioData?: ArrayBuffer };

async function profileToStored(profile: VoiceProfile): Promise<StoredProfile> {
  const { audioBlob, ...rest } = profile;
  let audioData: ArrayBuffer | undefined;
  if (audioBlob) {
    audioData = await audioBlob.arrayBuffer();
  }
  return { ...rest, audioData };
}

function storedToProfile(stored: StoredProfile): VoiceProfile {
  const { audioData, ...rest } = stored;
  let audioBlob: Blob | undefined;
  if (audioData) {
    audioBlob = new Blob([audioData], { type: "audio/wav" });
  }
  return { ...rest, audioBlob };
}

// ─── Public API ──────────────────────────────────────────────────────────────

export async function saveProfile(profile: VoiceProfile): Promise<void> {
  const stored = await profileToStored(profile);
  await withStore("readwrite", store => store.put(stored));
}

export async function loadProfile(id: string): Promise<VoiceProfile | null> {
  const stored = await withStore<StoredProfile | undefined>("readonly", store => store.get(id));
  return stored ? storedToProfile(stored) : null;
}

export async function listProfiles(): Promise<VoiceProfile[]> {
  const all = await withStore<StoredProfile[]>("readonly", store => store.getAll());
  return all.map(storedToProfile).sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteProfile(id: string): Promise<void> {
  await withStore("readwrite", store => store.delete(id));
}

export async function clearAllProfiles(): Promise<void> {
  await withStore("readwrite", store => store.clear());
}

export async function profileCount(): Promise<number> {
  return withStore("readonly", store => store.count());
}

// ─── Export/import helpers ───────────────────────────────────────────────────

export async function exportProfileAsJSON(profile: VoiceProfile): Promise<string> {
  const { audioBlob: _, ...exportable } = profile;
  return JSON.stringify(exportable, null, 2);
}

export function importProfileFromJSON(json: string): VoiceProfile {
  const data = JSON.parse(json);
  return data as VoiceProfile;
}
