import { useEffect, useState } from "react";
import { Fingerprint, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  browserSupportsWebAuthn,
  registerBiometric,
  getBiometricCredentials,
} from "@/lib/webauthn";
import { hasNativePasskeySupport } from "@/lib/nativePasskey";
import { isNativeApp, isIOSDevice } from "@/hooks/useIsNativeApp";

const DISMISS_KEY = "eterny_biometric_prompt_dismissed_v1";
const DISMISS_DAYS = 7; // Ripropone dopo 7 giorni se rifiutato

/**
 * Prompt one-shot che invita l'utente ad abilitare l'accesso biometrico
 * (Face ID / Touch ID / Passkey) se il dispositivo lo supporta e non è
 * ancora configurato. L'utente può rifiutare: verrà ripresentato dopo 7 giorni.
 */
const BiometricEnrollPrompt = () => {
  const [visible, setVisible] = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      // In iOS native WebView WebAuthn richiede Associated Domains configurato;
      // se il bridge nativo Passkey non è disponibile la registrazione fallisce
      // sempre con "Registrazione annullata". Meglio non mostrare il prompt.
      const nativePasskey = hasNativePasskeySupport();
      const iosNativeWithoutBridge = isNativeApp() && isIOSDevice() && !nativePasskey;
      if (iosNativeWithoutBridge) return;

      const supported = nativePasskey || browserSupportsWebAuthn();
      if (!supported) return;

      // Rispetta il "non mostrare più per un po'"
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedAt) {
        const ageMs = Date.now() - dismissedAt;
        if (ageMs < DISMISS_DAYS * 24 * 60 * 60 * 1000) return;
      }

      // Solo se NON già configurato
      try {
        const creds = await getBiometricCredentials();
        if (cancelled) return;
        if (!creds || creds.length === 0) {
          // Piccolo delay per non sovrapporsi ad altri prompt/toast
          setTimeout(() => !cancelled && setVisible(true), 1500);
        }
      } catch {
        /* silenzioso */
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnable = async () => {
    setRegistering(true);
    try {
      await registerBiometric();
      toast.success("Accesso biometrico attivato!");
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
      setVisible(false);
    } catch (error: any) {
      if (error?.name === "NotAllowedError") {
        toast.info("Registrazione annullata");
      } else {
        toast.error(error?.message || "Errore nella registrazione biometrica");
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm z-50 animate-in slide-in-from-bottom-5">
      <div className="rounded-xl border border-primary/30 bg-card/95 backdrop-blur-xl shadow-2xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
            <Fingerprint className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm">Accesso più rapido</p>
            <p className="text-xs text-muted-foreground mt-1">
              Abilita Face ID / Touch ID per accedere in un tocco, senza inserire la password.
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="flex-1"
            onClick={handleDismiss}
            disabled={registering}
          >
            Non ora
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={handleEnable}
            disabled={registering}
          >
            {registering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Abilita"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BiometricEnrollPrompt;
