/**
 * WebToNative Passkey Bridge (April 2026)
 *
 * Uses native Passkey APIs (iOS Keychain / Android Credential Manager)
 * via the WebToNative bridge. Credentials sync automatically across
 * the user's devices via iCloud Keychain (iOS) and Google Password
 * Manager (Android), so a single registration unlocks every device.
 *
 * Falls back transparently to standard WebAuthn (`@simplewebauthn/browser`)
 * when the native bridge is unavailable (web, older app builds).
 */

import { isNativeApp } from "@/hooks/useIsNativeApp";

type NativeBridge = {
  registerPasskey?: (opts: {
    challenge: string;
    rpId: string;
    rpName: string;
    userId: string;
    userName: string;
    callback: (data: any) => void;
  }) => void;
  authenticatePasskey?: (opts: {
    challenge: string;
    rpId: string;
    allowCredentials?: string[];
    callback: (data: any) => void;
  }) => void;
  isPasskeyAvailable?: (opts: { callback: (data: any) => void }) => void;
};

const getBridge = (): NativeBridge | null => {
  if (typeof window === "undefined") return null;
  const bridge =
    (window as any).WTN ??
    (window as any).w2n ??
    (window as any).WebToNative ??
    (window as any).nativeApp;
  return bridge && typeof bridge === "object" ? bridge : null;
};

/** Whether the running native shell exposes the Passkey API (April 2026+). */
export const hasNativePasskeySupport = (): boolean => {
  if (!isNativeApp()) return false;
  const bridge = getBridge();
  return !!(bridge?.registerPasskey && bridge?.authenticatePasskey);
};

/** Async check that asks the native shell whether passkeys are usable. */
export const isNativePasskeyAvailable = (): Promise<boolean> => {
  return new Promise((resolve) => {
    const bridge = getBridge();
    if (!bridge?.isPasskeyAvailable) {
      resolve(hasNativePasskeySupport());
      return;
    }
    try {
      bridge.isPasskeyAvailable({
        callback: (data: any) => resolve(data?.available === true),
      });
    } catch {
      resolve(false);
    }
  });
};

export interface NativeRegisterArgs {
  challenge: string;
  rpId: string;
  rpName: string;
  userId: string;
  userName: string;
}

export interface NativeRegisterResult {
  credentialId: string;
  publicKey: string;
  attestationObject?: string;
  clientDataJSON?: string;
}

/** Register a new passkey via the native bridge. */
export const nativeRegisterPasskey = (
  args: NativeRegisterArgs
): Promise<NativeRegisterResult> => {
  return new Promise((resolve, reject) => {
    const bridge = getBridge();
    if (!bridge?.registerPasskey) {
      reject(new Error("Native passkey bridge not available"));
      return;
    }
    try {
      bridge.registerPasskey({
        ...args,
        callback: (data: any) => {
          if (data?.error) reject(new Error(data.error));
          else if (data?.credentialId) resolve(data);
          else reject(new Error("Native passkey registration failed"));
        },
      });
    } catch (e: any) {
      reject(new Error(e?.message || "Native passkey error"));
    }
  });
};

export interface NativeAuthArgs {
  challenge: string;
  rpId: string;
  allowCredentials?: string[];
}

export interface NativeAuthResult {
  credentialId: string;
  signature: string;
  authenticatorData?: string;
  clientDataJSON?: string;
}

/** Authenticate with an existing passkey via the native bridge. */
export const nativeAuthenticatePasskey = (
  args: NativeAuthArgs
): Promise<NativeAuthResult> => {
  return new Promise((resolve, reject) => {
    const bridge = getBridge();
    if (!bridge?.authenticatePasskey) {
      reject(new Error("Native passkey bridge not available"));
      return;
    }
    try {
      bridge.authenticatePasskey({
        ...args,
        callback: (data: any) => {
          if (data?.error) reject(new Error(data.error));
          else if (data?.credentialId) resolve(data);
          else reject(new Error("Native passkey authentication failed"));
        },
      });
    } catch (e: any) {
      reject(new Error(e?.message || "Native passkey error"));
    }
  });
};

/** Friendly device label for storage. iCloud/GPM sync means it's shared. */
export const getNativeDeviceLabel = (): string => {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "Passkey (iCloud Keychain)";
  if (/Android/i.test(ua)) return "Passkey (Google Password Manager)";
  return "Passkey nativo";
};
