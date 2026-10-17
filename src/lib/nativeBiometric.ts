/**
 * WebToNative Native Biometric Bridge (WTN.Biometric)
 *
 * Uses the native iOS Keychain / Android Keystore guarded by
 * Face ID / Touch ID / fingerprint. Works inside the existing
 * WebToNative app builds — no WebAuthn, no new native build needed.
 *
 * Flow:
 *  - After a successful login, the session refresh token is stored
 *    in the native secure enclave via WTN.Biometric.saveSecret().
 *  - On the login page, "Accedi con Face ID" calls WTN.Biometric.show();
 *    on success the stored refresh token restores the session.
 *
 * Falls back silently when the bridge is unavailable (web browsers).
 */

import { isNativeApp } from "@/hooks/useIsNativeApp";
import { requestIOSBiometric, biometricResponseFailed } from "@/lib/nativeBiometricBridge";

type BiometricBridge = {
  checkStatus?: (opts: { callback?: (data: any) => void }) => void;
  saveSecret?: (opts: { secret: string; callback?: (data: any) => void }) => void;
  deleteSecret?: (opts: { callback?: (data: any) => void }) => void;
  show?: (opts: { prompt?: string; callback?: (data: any) => void }) => void;
};

const getBiometricBridge = (): BiometricBridge | null => {
  if (typeof window === "undefined") return null;
  const wtn =
    (window as any).WTN ??
    (window as any).w2n ??
    (window as any).WebToNative ??
    (window as any).nativeApp;
  const bio = wtn?.Biometric;
  return bio && typeof bio === "object" ? bio : null;
};

/** True when running in the native app AND the Biometric module exists. */
export const hasNativeBiometricSupport = (): boolean => {
  if (!isNativeApp()) return false;
  const bio = getBiometricBridge();
  return !!(bio?.show && bio?.saveSecret);
};

/** Ask the native shell whether biometrics are enrolled/available. */
export const checkNativeBiometricStatus = (): Promise<boolean> => {
  return new Promise((resolve) => {
    const bio = getBiometricBridge();
    if (!bio?.checkStatus) {
      resolve(hasNativeBiometricSupport());
      return;
    }
    const timer = setTimeout(() => resolve(hasNativeBiometricSupport()), 3000);
    try {
      bio.checkStatus({
        callback: (data: any) => {
          clearTimeout(timer);
          if (data == null) return resolve(true);
          if (data.available === false || data.status === "unavailable") return resolve(false);
          resolve(true);
        },
      });
    } catch {
      clearTimeout(timer);
      resolve(false);
    }
  });
};

const SECRET_FLAG = "eterny_native_bio_enabled";

export const isNativeBiometricEnabled = (): boolean =>
  localStorage.getItem(SECRET_FLAG) === "1";

/** Store the session refresh token in the native secure enclave. */
export const saveNativeBiometricSecret = (
  refreshToken: string,
  email: string
): Promise<boolean> => enqueueSave(async () => {
  const secret = JSON.stringify({ refresh_token: refreshToken, email });
  const nativeRequest = requestIOSBiometric("saveBiometricSecret", { secret }, 30000);
  if (nativeRequest) {
    const response = await nativeRequest;
    if (biometricResponseFailed(response)) return false;
    localStorage.setItem(SECRET_FLAG, "1");
    return true;
  }
  return new Promise((resolve) => {
    const bio = getBiometricBridge();
    if (!bio?.saveSecret) return resolve(false);
    const timer = setTimeout(() => resolve(false), 30000);
    let settled = false;
    try {
      bio.saveSecret({
        secret,
        callback: (data: any) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (biometricResponseFailed(data)) return resolve(false);
          localStorage.setItem(SECRET_FLAG, "1");
          resolve(true);
        },
      });
    } catch {
      clearTimeout(timer);
      resolve(false);
    }
  });
});

// Token renewal and manual activation must not overwrite each other's callbacks.
let saveQueue: Promise<unknown> = Promise.resolve();
function enqueueSave<T>(operation: () => Promise<T>): Promise<T> {
  const result = saveQueue.then(operation, operation);
  saveQueue = result.catch(() => undefined);
  return result;
}

/** Remove the stored secret (user disabled biometric unlock). */
export const deleteNativeBiometricSecret = (): Promise<void> => {
  const nativeRequest = requestIOSBiometric("deleteBiometricSecret", {}, 10000);
  if (nativeRequest) return nativeRequest.then((response) => {
    if (biometricResponseFailed(response)) throw new Error("Disattivazione Face ID non riuscita. Riprova.");
    localStorage.removeItem(SECRET_FLAG);
  });
  return new Promise((resolve) => {
    localStorage.removeItem(SECRET_FLAG);
    const bio = getBiometricBridge();
    if (!bio?.deleteSecret) return resolve();
    try {
      bio.deleteSecret({ callback: () => resolve() });
      setTimeout(resolve, 3000);
    } catch {
      resolve();
    }
  });
};

export interface NativeBiometricUnlockResult {
  refreshToken: string;
  email: string;
}

/**
 * Show the native Face ID / fingerprint prompt. On success returns the
 * stored refresh token + email. Rejects on cancel/failure.
 */
export const unlockWithNativeBiometric = (): Promise<NativeBiometricUnlockResult> => {
  return new Promise((resolve, reject) => {
    const bio = getBiometricBridge();
    if (!bio?.show) {
      reject(new Error("Biometria nativa non disponibile"));
      return;
    }
    const timer = setTimeout(() => reject(new Error("Timeout biometria")), 60000);
    const callback = (data: any) => {
          clearTimeout(timer);
          // Failure signals from the native side
          if (
            biometricResponseFailed(data)
          ) {
            const err: any = new Error(data?.error || "Autenticazione annullata");
            err.name = "NotAllowedError";
            return reject(err);
          }
          // Success: the secret comes back in the payload (key name varies
          // across bridge versions — check the common ones).
          const raw =
            data.secret ?? data.data ?? data.value ?? data.result ?? null;
          if (typeof raw === "string" && raw.length > 0) {
            try {
              const parsed = JSON.parse(raw);
              if (parsed?.refresh_token) {
                return resolve({
                  refreshToken: parsed.refresh_token,
                  email: parsed.email || "",
                });
              }
            } catch {
              // Not JSON — maybe the raw refresh token itself
              return resolve({ refreshToken: raw, email: "" });
            }
          }
          reject(new Error("Segreto biometrico non trovato"));
        };
    try {
      const nativeRequest = requestIOSBiometric("showBiometric", { prompt: "Accedi al tuo Gemello" }, 60000);
      if (nativeRequest) void nativeRequest.then(callback, (error) => { clearTimeout(timer); reject(error); });
      else bio.show({ prompt: "Accedi al tuo Gemello", callback });
    } catch (e: any) {
      clearTimeout(timer);
      reject(new Error(e?.message || "Errore biometria nativa"));
    }
  });
};

/**
 * Keep the keychain secret in sync with the rotating refresh token.
 * Supabase refresh tokens are single-use, so every TOKEN_REFRESHED must
 * overwrite the stored secret or Face ID unlock will fail later.
 */
export const syncNativeBiometricSecret = async (
  refreshToken?: string | null,
  email?: string | null
) => {
  if (!refreshToken || !isNativeBiometricEnabled() || !hasNativeBiometricSupport()) return;
  try {
    await saveNativeBiometricSecret(refreshToken, email || "");
  } catch {
    console.warn("[NativeBio] aggiornamento biometria non confermato");
  }
};

/**
 * Sign out. When Face ID unlock is enabled, only the local session is
 * dropped (no server revoke) so the token kept in the keychain stays valid.
 */
export const biometricAwareSignOut = async (supabase: any) => {
  if (isNativeBiometricEnabled() && hasNativeBiometricSupport()) {
    try {
      const auth = supabase.auth as any;
      if (typeof auth._removeSession === "function") {
        await auth._removeSession();
        return;
      }
    } catch (e) {
      console.warn("[NativeBio] local sign-out failed:", e);
    }
  }
  await supabase.auth.signOut();
};
