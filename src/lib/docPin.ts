// PIN-based encryption key for the identity document vault.
// The PIN never leaves the device: only a random salt and a verification hash
// (PBKDF2 of the PIN with a second salt) are stored in the account preferences.
import { deriveKey } from "@/lib/crypto";
import { loadPreference, savePreference } from "@/lib/userPreferences";

const PREF_KEY = "documents_pin" as never;

export type DocPinRecord = {
  salt: string;
  verifySalt: string;
  verification: string;
};

function toB64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function fromB64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

async function verificationHash(pin: string, verifySalt: Uint8Array): Promise<string> {
  const baseKey = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new Uint8Array(verifySalt), iterations: 100000, hash: "SHA-256" },
    baseKey,
    256,
  );
  return toB64(new Uint8Array(bits));
}

/** Returns the stored PIN record for the signed-in account, or null when no PIN is set. */
export async function loadDocPinRecord(): Promise<DocPinRecord | null> {
  return await loadPreference<DocPinRecord>(PREF_KEY);
}

/** Creates the PIN for the account and returns the derived encryption key. */
export async function createDocPin(pin: string): Promise<CryptoKey> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const verifySalt = window.crypto.getRandomValues(new Uint8Array(16));
  const record: DocPinRecord = {
    salt: toB64(salt),
    verifySalt: toB64(verifySalt),
    verification: await verificationHash(pin, verifySalt),
  };
  await savePreference(PREF_KEY, record);
  return await deriveKey(pin, salt);
}

/** Verifies the PIN against the stored record and returns the derived key, or null when wrong. */
export async function unlockWithDocPin(pin: string, record: DocPinRecord): Promise<CryptoKey | null> {
  const expected = await verificationHash(pin, fromB64(record.verifySalt));
  if (expected !== record.verification) return null;
  return await deriveKey(pin, fromB64(record.salt));
}
