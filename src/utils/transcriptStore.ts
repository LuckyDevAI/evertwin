// src/utils/transcriptStore.ts
// IndexedDB persistence for speech transcripts

import type { TranscriptSegment } from "../hooks/useSpeechRecognition";

export interface SavedTranscript {
  id: string;
  title: string;
  text: string;
  segments: TranscriptSegment[];
  language: string;
  createdAt: number;
  updatedAt: number;
  wordCount: number;
  duration: number;
  tags: string[];
}

const DB_NAME    = "STT_TranscriptDB";
const DB_VERSION = 1;
const STORE_NAME = "transcripts";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
        store.createIndex("language",  "language",  { unique: false });
        store.createIndex("title",     "title",     { unique: false });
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

export async function saveTranscript(transcript: SavedTranscript): Promise<void> {
  await withStore("readwrite", store => store.put(transcript));
}

export async function loadTranscript(id: string): Promise<SavedTranscript | null> {
  const result = await withStore<SavedTranscript | undefined>("readonly", store => store.get(id));
  return result ?? null;
}

export async function listTranscripts(): Promise<SavedTranscript[]> {
  const all = await withStore<SavedTranscript[]>("readonly", store => store.getAll());
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteTranscript(id: string): Promise<void> {
  await withStore("readwrite", store => store.delete(id));
}

export async function clearAllTranscripts(): Promise<void> {
  await withStore("readwrite", store => store.clear());
}

export async function searchTranscripts(query: string): Promise<SavedTranscript[]> {
  const all = await listTranscripts();
  const lowerQuery = query.toLowerCase();
  return all.filter(t =>
    t.title.toLowerCase().includes(lowerQuery) ||
    t.text.toLowerCase().includes(lowerQuery) ||
    t.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
}

export async function updateTranscript(
  id: string,
  updates: Partial<Omit<SavedTranscript, "id">>,
): Promise<void> {
  const existing = await loadTranscript(id);
  if (!existing) throw new Error("Transcript not found");
  const updated: SavedTranscript = { ...existing, ...updates, updatedAt: Date.now() };
  await saveTranscript(updated);
}

export function generateTranscriptId(): string {
  return `tr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function calculateDuration(segments: TranscriptSegment[]): number {
  if (segments.length === 0) return 0;
  const first = segments[0].timestamp;
  const last  = segments[segments.length - 1].timestamp;
  return Math.round((last - first) / 1000);
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function exportAsJSON(transcript: SavedTranscript): string {
  return JSON.stringify(transcript, null, 2);
}

export function exportAsTXT(transcript: SavedTranscript): string {
  const header = `${transcript.title}\n${"=".repeat(transcript.title.length)}\n\n`;
  const meta   = `Lingua: ${transcript.language}\nData: ${new Date(transcript.createdAt).toLocaleString()}\nParole: ${transcript.wordCount}\n\n`;
  return header + meta + transcript.text;
}

export function exportAsSRT(transcript: SavedTranscript): string {
  if (transcript.segments.length === 0) return "";
  let srt = "";
  transcript.segments.forEach((seg, i) => {
    const startMs = seg.timestamp;
    const endMs   = i < transcript.segments.length - 1
      ? transcript.segments[i + 1].timestamp
      : startMs + 3000;
    const formatTime = (ms: number) => {
      const date = new Date(ms);
      const h = String(date.getUTCHours()).padStart(2, "0");
      const m = String(date.getUTCMinutes()).padStart(2, "0");
      const s = String(date.getUTCSeconds()).padStart(2, "0");
      const ml = String(date.getUTCMilliseconds()).padStart(3, "0");
      return `${h}:${m}:${s},${ml}`;
    };
    srt += `${i + 1}\n${formatTime(startMs)} --> ${formatTime(endMs)}\n${seg.text}\n\n`;
  });
  return srt;
}
