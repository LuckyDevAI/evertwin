import {
  startRegistration as webStartRegistration,
  startAuthentication as webStartAuthentication,
  browserSupportsWebAuthn as webSupportsWebAuthn,
} from "@simplewebauthn/browser";
import { Capacitor } from "@capacitor/core";
import { isCapacitorNative, getCapacitorPlatform } from "@/lib/nativePlatform";

/** Capacitor: native Credential Manager / Keychain via capacitor-webauthn. */
async function capPlugin() {
  const { Webauthn } = await import("capacitor-webauthn");
  // Never resolve a Promise with the Capacitor proxy: its `then` property
  // becomes an unsupported native method and leaves credential calls pending.
  return { plugin: Webauthn };
}
const browserSupportsWebAuthn = (): boolean => isCapacitorNative() || webSupportsWebAuthn();
const startRegistration = async ({ optionsJSON }: { optionsJSON: any }) =>
  isCapacitorNative() ? (await capPlugin()).plugin.startRegistration(optionsJSON) as any : webStartRegistration({ optionsJSON });
const startAuthentication = async ({ optionsJSON }: { optionsJSON: any }) =>
  isCapacitorNative() ? (await capPlugin()).plugin.startAuthentication(optionsJSON) as any : webStartAuthentication({ optionsJSON });
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { supabase } from "@/integrations/supabase/client";
import {
  hasNativePasskeySupport,
  nativeRegisterPasskey,
  nativeAuthenticatePasskey,
  getNativeDeviceLabel,
} from "@/lib/nativePasskey";

// Re-export for convenience
export { browserSupportsWebAuthn };

/**
 * True quando il dispositivo espone un autenticatore di piattaforma
 * (Windows Hello, Touch ID / Face ID su macOS-iOS Safari, biometria Android).
 * Usato per mostrare le passkey anche su web desktop e mobile browser.
 */
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (isCapacitorNative()) {
    // A failed bridge check is unknown, not evidence of unsupported hardware.
    // Never request registration/Face ID here: this check runs before consent.
    if (!Capacitor.isPluginAvailable("Webauthn")) {
      throw new Error("Native passkey plugin is not registered");
    }
    const probe = async (): Promise<boolean> => {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const result = await Promise.race([
          capPlugin().then(({ plugin }) => plugin.isWebAuthnAvailable()),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error("Native passkey check timed out")), 2500);
          }),
        ]);
        if (typeof result?.value !== "boolean") {
          throw new Error("Invalid native passkey availability response");
        }
        return result.value;
      } finally {
        if (timeout !== undefined) clearTimeout(timeout);
      }
    };
    try {
      return await probe();
    } catch (error) {
      // Retry only the read-only iOS probe once, never credential operations.
      if (getCapacitorPlatform() !== "ios") throw error;
      return await probe();
    }
  }
  try {
    if (hasNativePasskeySupport()) return true;
    if (!browserSupportsWebAuthn()) return false;
    const pk = (window as any).PublicKeyCredential;
    if (!pk?.isUserVerifyingPlatformAuthenticatorAvailable) return false;
    return await pk.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}


function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert base64 to base64url (required by WebAuthn)
function base64ToBase64url(base64: string): string {
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const RP_NAME = "EternyTwin";
const RP_ID = typeof window !== "undefined" ? window.location.hostname : "localhost";

/**
 * Register a new biometric credential for the authenticated user
 */
export async function registerBiometric(expectedUserId?: string): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token || (expectedUserId && session.user.id !== expectedUserId)) {
    throw new Error("Accedi per attivare la biometria");
  }
  const headers = { Authorization: `Bearer ${session.access_token}` };
  const requireSameAccount = async () => {
    const { data: { session: current } } = await supabase.auth.getSession();
    if (!current?.access_token || current.user.id !== session.user.id) {
      throw new Error("Account cambiato durante l’attivazione");
    }
    return { Authorization: `Bearer ${current.access_token}` };
  };
  const useNative = hasNativePasskeySupport();
  if (!useNative && !browserSupportsWebAuthn()) {
    throw new Error("Autenticazione rapida non supportata su questo dispositivo");
  }

  // 1. Get challenge from server
  const { data: challengeData, error: challengeError } = await supabase.functions.invoke(
    "webauthn-register",
    { body: { action: "generate-challenge" }, headers }
  );

  if (challengeError || challengeData?.error || challengeData?.userId !== session.user.id) {
    throw new Error(challengeData?.error || "Errore nella generazione della challenge");
  }

  // 1b. Native bridge path (iCloud Keychain / Google Password Manager sync)
  if (useNative) {
    const nativeResult = await nativeRegisterPasskey({
      challenge: challengeData.challenge,
      rpId: RP_ID,
      rpName: RP_NAME,
      userId: challengeData.userId,
      userName: challengeData.userName,
    });

    if (!nativeResult.attestationObject || !nativeResult.clientDataJSON) {
      throw new Error("Conferma passkey incompleta: aggiorna l’app");
    }
    const id = base64ToBase64url(nativeResult.credentialId);

    const { data: nativeVerify, error: nativeVerifyErr } = await supabase.functions.invoke(
      "webauthn-register",
      {
        headers: await requireSameAccount(),
        body: {
          action: "verify-registration",
          deviceName: getNativeDeviceLabel(),
          attestation: {
            id, rawId: id, type: "public-key", clientExtensionResults: {},
            response: {
              attestationObject: base64ToBase64url(nativeResult.attestationObject),
              clientDataJSON: base64ToBase64url(nativeResult.clientDataJSON),
            },
          },
        },
      }
    );
    if (nativeVerifyErr || nativeVerify?.error || nativeVerify?.success !== true) {
      throw new Error(nativeVerify?.error || "Errore nella registrazione passkey");
    }
    return true;
  }

  // 2. Create registration options
  const options: PublicKeyCredentialCreationOptionsJSON = {
    challenge: base64ToBase64url(challengeData.challenge),
    rp: {
      name: RP_NAME,
      id: RP_ID,
    },
    user: {
      id: base64ToBase64url(btoa(challengeData.userId)),
      name: challengeData.userName,
      displayName: challengeData.userName,
    },
    pubKeyCredParams: [
      { alg: -7, type: "public-key" },   // ES256
      { alg: -257, type: "public-key" },  // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: "platform", // Only platform authenticators (Face ID, fingerprint)
      userVerification: "required",
      residentKey: "preferred",
    },
    timeout: 60000,
    attestation: "none",
    excludeCredentials: (challengeData.excludeCredentials || []).map((id: string) => ({
      id: base64ToBase64url(id),
      type: "public-key" as const,
    })),
  };

  // 3. Start registration (triggers biometric prompt)
  const registration = await startRegistration({ optionsJSON: options });

  // 4. Send credential to server for storage
  const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
    "webauthn-register",
    {
      headers: await requireSameAccount(),
      body: {
        action: "verify-registration",
        attestation: registration,
        deviceName: getDeviceName(),
      },
    }
  );

  if (verifyError || verifyData?.error || verifyData?.success !== true) {
    throw new Error(verifyData?.error || "Errore nella registrazione");
  }

  return true;
}

/**
 * Authenticate with biometrics for login
 */
export async function authenticateWithBiometric(email: string): Promise<string | null> {
  const useNative = hasNativePasskeySupport();
  if (!useNative && !browserSupportsWebAuthn()) {
    throw new Error("Autenticazione rapida non supportata su questo dispositivo");
  }

  // 1. Get challenge from server (no auth needed)
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webauthn-authenticate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ action: "generate-challenge", email }),
    }
  );

  const challengeData = await response.json();
  if (challengeData.error) {
    throw new Error(challengeData.error);
  }

  // 1b. Native bridge path
  if (useNative) {
    const nativeAuth = await nativeAuthenticatePasskey({
      challenge: challengeData.challenge,
      rpId: RP_ID,
      allowCredentials: challengeData.allowCredentials || [],
    });

    if (!nativeAuth.signature || !nativeAuth.authenticatorData || !nativeAuth.clientDataJSON) {
      throw new Error("Conferma passkey incompleta: aggiorna l’app");
    }
    const id = base64ToBase64url(nativeAuth.credentialId);

    const verifyResp = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webauthn-authenticate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          action: "verify-authentication",
          email,
          credentialId: id,
          assertion: {
            id, rawId: id, type: "public-key", clientExtensionResults: {},
            response: {
              signature: base64ToBase64url(nativeAuth.signature),
              authenticatorData: base64ToBase64url(nativeAuth.authenticatorData),
              clientDataJSON: base64ToBase64url(nativeAuth.clientDataJSON),
            },
          },
        }),
      }
    );
    const verifyJson = await verifyResp.json();
    if (verifyJson.error) throw new Error(verifyJson.error);
    return verifyJson.actionLink || null;
  }

  // 2. Create authentication options
  const options: PublicKeyCredentialRequestOptionsJSON = {
    challenge: base64ToBase64url(challengeData.challenge),
    rpId: RP_ID,
    allowCredentials: (challengeData.allowCredentials || []).map((id: string) => ({
      id: base64ToBase64url(id),
      type: "public-key" as const,
    })),
    userVerification: "required",
    timeout: 60000,
  };

  // 3. Start authentication (triggers biometric prompt)
  const authentication = await startAuthentication({ optionsJSON: options });

  // 4. Verify on server
  const verifyResponse = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webauthn-authenticate`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        action: "verify-authentication",
        email,
        credentialId: authentication.id,
        assertion: authentication,
      }),
    }
  );

  const verifyData = await verifyResponse.json();
  if (verifyData.error) {
    throw new Error(verifyData.error);
  }

  return verifyData.actionLink || null;
}

/**
 * Check if user has registered biometric credentials
 */
export async function hasBiometricCredentials(): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data, error } = await supabase
    .from("webauthn_credentials")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (error) return false;
  return (data?.length || 0) > 0;
}

/**
 * Get list of registered biometric credentials
 */
export async function getBiometricCredentials() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("webauthn_credentials")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return data || [];
}

/**
 * Delete a biometric credential
 */
export async function deleteBiometricCredential(id: string) {
  const { error } = await supabase
    .from("webauthn_credentials")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

function getDeviceName(): string {
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return "iPhone (Face ID)";
  if (/iPad/i.test(ua)) return "iPad (Face ID)";
  if (/Mac/i.test(ua)) return "Mac (Touch ID)";
  if (/Android/i.test(ua)) return "Android (Impronta)";
  if (/Windows/i.test(ua)) return "Windows Hello";
  return "Dispositivo biometrico";
}
