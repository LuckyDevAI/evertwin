import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Fingerprint, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { biometricSetupCopy } from "@/i18n/biometricSetup";
import { loadBiometricSetup, rememberBiometricSetup, shouldOfferBiometricSetup, type BiometricSetupState } from "@/lib/biometricSetup";
import { registerBiometric } from "@/lib/webauthn";
import { deviceBiometricName } from "@/lib/deviceBiometricLabel";

interface AccessState {
  status: BiometricSetupState | null;
  checking: boolean;
  busy: boolean;
  error: "loadError" | "error" | "cancelled" | null;
  activate: () => Promise<void>;
  refresh: () => Promise<void>;
}
const AccessContext = createContext<AccessState | null>(null);

export function BiometricAccessProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [status, setStatus] = useState<BiometricSetupState | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccessState["error"]>(null);
  const mounted = useRef(false);
  const inFlight = useRef(false);
  const { currentLanguage } = useLanguage();
  const copy = biometricSetupCopy(currentLanguage);

  const refresh = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const next = await loadBiometricSetup(userId);
      if (mounted.current) setStatus(next);
    } catch {
      if (mounted.current) setError("loadError");
    } finally {
      if (mounted.current) setChecking(false);
    }
  }, [userId]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; };
  }, [refresh]);

  const dismiss = () => {
    setStatus(previous => previous ? { ...previous, handled: true } : previous);
    void rememberBiometricSetup(userId).catch(() => { /* account-scoped local fallback */ });
  };

  const activate = async () => {
    if (inFlight.current || checking || !status?.supported) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const registered = await registerBiometric(userId);
      if (!registered) throw new Error("Registration incomplete");
      if (!mounted.current) return;
      // Only server-verified registration counts as enabled.
      setStatus(previous => previous ? { ...previous, enabled: true, handled: true } : previous);
      toast.success(copy.success);
      void rememberBiometricSetup(userId).catch(() => {});
    } catch (e) {
      if (!mounted.current) return;
      const cancelled = e instanceof Error && /NotAllowedError|cancel|annull|AbortError/i.test(`${e.name} ${e.message}`);
      setError(cancelled ? "cancelled" : "error");
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const open = !checking && status !== null && shouldOfferBiometricSetup(status);
  return (
    <AccessContext.Provider value={{ status, checking, busy, error, activate, refresh }}>
      {children}
      <AlertDialog open={open} onOpenChange={next => { if (!next && !busy) dismiss(); }}>
        <AlertDialogContent className="max-w-[min(28rem,calc(100%-2rem))] rounded-lg max-h-[85dvh] overflow-y-auto scrollbar-hide">
          <AlertDialogHeader>
            <Fingerprint className="h-10 w-10 text-primary mx-auto sm:mx-0" aria-hidden="true" />
            <AlertDialogTitle className="text-xl tracking-normal">{copy.prompt}</AlertDialogTitle>
            <AlertDialogDescription>{copy.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{copy[error]}</p>}
          <AlertDialogFooter className="gap-2">
            <Button variant="outline" className="min-h-12" onClick={dismiss} disabled={busy}>{copy.later}</Button>
            <Button className="min-h-12 h-auto py-3 gap-2 whitespace-normal" onClick={() => void activate()} disabled={busy}>
              {busy ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> : <Fingerprint className="h-5 w-5 shrink-0" />}
              {busy ? copy.activating : copy.activate}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AccessContext.Provider>
  );
}

export function BiometricSettings() {
  const access = useContext(AccessContext);
  const { currentLanguage } = useLanguage();
  const copy = biometricSetupCopy(currentLanguage);
  if (!access) return null;
  const { status, checking, busy, error, activate, refresh } = access;
  return (
    <section className="space-y-3 py-4 border-y border-border" aria-label={copy.title}>
      <h3 className="font-display text-lg font-semibold flex items-center gap-2">
        <Fingerprint className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />{copy.title}
      </h3>
      {checking ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label={copy.activating} />
        : error === "loadError" ? <Button variant="outline" className="min-h-12" onClick={() => void refresh()}>{copy.retry}</Button>
        : status?.supported ? <Button className="w-full sm:w-auto min-h-12 h-auto py-3 gap-2 whitespace-normal" onClick={() => void activate()} disabled={busy}>
          {busy ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> : <Fingerprint className="h-5 w-5 shrink-0" />}
          {busy ? copy.activating : `Registra ${deviceBiometricName()} su questo dispositivo`}
        </Button> : status?.enabled ? null : <p className="text-sm text-muted-foreground">{copy.unavailable}</p>}
      {!checking && status?.enabled && <p role="status" className="text-sm text-primary flex items-center gap-2"><ShieldCheck className="h-5 w-5 shrink-0" />{copy.enabled}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{copy[error]}</p>}
    </section>
  );
}