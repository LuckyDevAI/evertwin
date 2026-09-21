// Generic browser crypto utilities for file encryption

export async function encryptFile(
  file: File,
  key: CryptoKey
): Promise<{ encryptedBuffer: ArrayBuffer; iv: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(12)) as Uint8Array;
  const algorithm = { name: "AES-GCM", iv };

  const fileBuffer = await file.arrayBuffer();

  const encryptedBuffer = await crypto.subtle.encrypt(algorithm, key, fileBuffer);

  return { encryptedBuffer, iv };
}

export async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  const saltBuffer = new Uint8Array(salt);

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBuffer, iterations: 100000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
