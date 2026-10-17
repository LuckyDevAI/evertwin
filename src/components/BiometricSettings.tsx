import { useState, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Fingerprint, Loader2, Trash2, Plus, Smartphone, Cloud } from "lucide-react";
import {
  browserSupportsWebAuthn,
  registerBiometric,
  getBiometricCredentials,
  deleteBiometricCredential,
} from "@/lib/webauthn";
import { hasNativePasskeySupport } from "@/lib/nativePasskey";
import {
  hasNativeBiometricSupport,
  isNativeBiometricEnabled,
  saveNativeBiometricSecret,
  deleteNativeBiometricSecret,
} from "@/lib/nativeBiometric";
import { supabase } from "@/integrations/supabase/client";
import { isNativeApp, isIOSDevice } from "@/hooks/useIsNativeApp";

const BiometricSettings = () => {
  const [supported, setSupported] = useState(false);
  const [nativePasskey, setNativePasskey] = useState(false);
  const [iosNativeWithoutBridge, setIosNativeWithoutBridge] = useState(false);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [nativeBioSupported] = useState(() => hasNativeBiometricSupport());
  const [nativeBioEnabled, setNativeBioEnabled] = useState(() => isNativeBiometricEnabled());
  const [nativeBioBusy, setNativeBioBusy] = useState(false);

  useEffect(() => {
    const native = hasNativePasskeySupport();
    setNativePasskey(native);
    // WebToNative iOS currently does not expose a native Passkey bridge,
    // so WebAuthn in iOS WebView fails. Hide this section entirely on
    // iOS native without the bridge to avoid misleading biometric labels.
    // iOS WKWebView (iOS 16+) supports WebAuthn: always show the section.
    setIosNativeWithoutBridge(false);
    setSupported(native || browserSupportsWebAuthn());
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      const creds = await getBiometricCredentials();
      setCredentials(creds);
    } catch (e) {
      console.error("Error loading biometric credentials:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setRegistering(true);
    try {
      await registerBiometric();
      toast.success("Biometria registrata con successo!");
      await loadCredentials();
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error.name === "NotAllowedError") {
        toast.error("Registrazione annullata");
      } else {
        toast.error(error.message || "Errore nella registrazione biometrica");
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteBiometricCredential(id);
      toast.success("Credenziale rimossa");
      setCredentials(prev => prev.filter(c => c.id !== id));
    } catch (e: any) {
      toast.error("Errore nella rimozione");
    }
  };

  const handleToggleNativeBio = async () => {
    setNativeBioBusy(true);
    try {
      if (nativeBioEnabled) {
        await deleteNativeBiometricSecret();
        setNativeBioEnabled(false);
        toast.success("Sblocco con Face ID disattivato");
      } else {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.refresh_token) throw new Error("Sessione non trovata");
        const ok = await saveNativeBiometricSecret(
          session.refresh_token,
          session.user?.email || ""
        );
        if (!ok) throw new Error("Il telefono non ha salvato lo sblocco. Verifica che Face ID / impronta sia configurato nelle impostazioni del telefono e riprova.");
        setNativeBioEnabled(true);
        toast.success("Face ID attivato! Al prossimo accesso basterà il volto.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Errore nella configurazione del Face ID");
    } finally {
      setNativeBioBusy(false);
    }
  };

  if (iosNativeWithoutBridge) return null;

  if (!supported && !nativeBioSupported) {
    return (
      <div className="p-4 rounded-lg bg-secondary/50 border border-border text-sm text-muted-foreground">
        <Fingerprint className="h-5 w-5 mb-2" />
        Il tuo browser o dispositivo non supporta l'autenticazione rapida (WebAuthn).
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-semibold flex items-center gap-2">
          <Fingerprint className="h-5 w-5 text-primary" />
          Accesso Biometrico
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Usa impronta digitale o Face ID per accedere rapidamente
        </p>
        {nativePasskey && (
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
            <Cloud className="h-3 w-3" />
            Sync automatico iCloud Keychain / Google Password Manager
          </div>
        )}
      </div>

      {nativeBioSupported && (
        <div className="flex items-center justify-between p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-center gap-3">
            <Fingerprint className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium">Sblocco con Face ID / impronta</p>
              <p className="text-xs text-muted-foreground">
                {nativeBioEnabled
                  ? "Attivo: al prossimo accesso basterà il riconoscimento biometrico"
                  : "Attivalo per entrare nell'app senza password"}
              </p>
            </div>
          </div>
          <Button
            variant={nativeBioEnabled ? "outline" : "default"}
            size="sm"
            onClick={handleToggleNativeBio}
            disabled={nativeBioBusy}
          >
            {nativeBioBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : nativeBioEnabled ? (
              "Disattiva"
            ) : (
              "Attiva"
            )}
          </Button>
        </div>
      )}

      {/* Su app nativa senza bridge Passkey, WebAuthn nella WebView fallisce:
          mostriamo solo lo sblocco nativo Face ID qui sopra. */}
      {nativeBioSupported && !nativePasskey ? null : loading ? (
        <div className="flex justify-center p-4">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {credentials.length > 0 && (
            <div className="space-y-2">
              {credentials.map((cred) => (
                <div
                  key={cred.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{cred.device_name || "Dispositivo"}</p>
                      <p className="text-xs text-muted-foreground">
                        Registrato il {new Date(cred.created_at).toLocaleDateString("it-IT")}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(cred.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <Button
            onClick={handleRegister}
            disabled={registering}
            variant="outline"
            className="w-full"
          >
            {registering ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {credentials.length > 0 ? "Aggiungi altro dispositivo" : "Registra biometria"}
          </Button>
        </>
      )}
    </div>
  );
};

export default BiometricSettings;
