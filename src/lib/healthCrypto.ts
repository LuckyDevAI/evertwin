// AES-256 encryption utilities for health data
// Uses Web Crypto API for browser-side encryption

const ALGORITHM = "AES-GCM";
const KEY_LENGTH = 256;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const ITERATIONS = 100000;

// Convert string to ArrayBuffer
function stringToBuffer(str: string): ArrayBuffer {
  return new TextEncoder().encode(str).buffer as ArrayBuffer;
}

// Convert ArrayBuffer to string
function bufferToString(buffer: ArrayBuffer): string {
  return new TextDecoder().decode(buffer);
}

// Convert ArrayBuffer to base64
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert base64 to ArrayBuffer
function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Generate a random salt
export function generateSalt(): string {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  return bufferToBase64(salt.buffer as ArrayBuffer);
}

// Derive encryption key from password using PBKDF2
async function deriveKey(password: string, salt: string): Promise<CryptoKey> {
  const passwordBuffer = stringToBuffer(password);
  const saltBuffer = base64ToBuffer(salt);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    passwordBuffer,
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ["encrypt", "decrypt"]
  );
}

// Generate a verification hash for the password
export async function generateVerificationHash(password: string, salt: string): Promise<string> {
  const key = await deriveKey(password, salt);
  const testData = stringToBuffer("VERIFICATION_STRING");
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  
  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    testData
  );
  
  // Combine IV and encrypted data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  return bufferToBase64(combined.buffer as ArrayBuffer);
}

// Verify password against stored hash
export async function verifyPassword(password: string, salt: string, verificationHash: string): Promise<boolean> {
  try {
    const key = await deriveKey(password, salt);
    const combined = new Uint8Array(base64ToBuffer(verificationHash));
    
    const iv = combined.slice(0, IV_LENGTH);
    const encrypted = combined.slice(IV_LENGTH);
    
    const decrypted = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv },
      key,
      encrypted
    );
    
    return bufferToString(decrypted) === "VERIFICATION_STRING";
  } catch {
    return false;
  }
}

// Encrypt data with password
export async function encryptData(data: any, password: string, salt: string): Promise<string> {
  const key = await deriveKey(password, salt);
  const jsonString = JSON.stringify(data);
  const dataBuffer = stringToBuffer(jsonString);
  
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  
  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    dataBuffer
  );
  
  // Combine IV and encrypted data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  
  return bufferToBase64(combined.buffer as ArrayBuffer);
}

// Decrypt data with password
export async function decryptData<T = any>(encryptedData: string, password: string, salt: string): Promise<T> {
  const key = await deriveKey(password, salt);
  const combined = new Uint8Array(base64ToBuffer(encryptedData));
  
  const iv = combined.slice(0, IV_LENGTH);
  const encrypted = combined.slice(IV_LENGTH);
  
  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv },
    key,
    encrypted
  );
  
  const jsonString = bufferToString(decrypted);
  return JSON.parse(jsonString);
}

// Generate a cryptographically secure OTP code
export function generateOTP(): string {
  const array = new Uint8Array(6);
  crypto.getRandomValues(array);
  let otp = "";
  for (let i = 0; i < 6; i++) {
    otp += (array[i] % 10).toString();
  }
  return otp;
}

// Hash OTP code using SHA-256 (matches DB function hash_otp_code)
export async function hashOTPCode(otp: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(otp);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Generate a secure session token
export function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return bufferToBase64(bytes.buffer as ArrayBuffer);
}
