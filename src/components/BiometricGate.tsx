import { ReactNode, useCallback, useEffect, useState } from "react";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isCapacitorNative } from "@/lib/nativePlatform";
import {
  biometricAvailable, quickUnlockAsked, quickUnlockEnabled, setQuickUnlock, verifyBiometric,
} from "@/lib/biometric";

type State = "checking" | "locked" | "open";

export function BiometricGate({ children }: { children: ReactNode }) {
  const native = isCapacitorNative();
  const [state, setState] = useState<State>(native && quickUnlockEnabled() ? "checking" : "open");
  const [offer, setOffer] = useState(false);

  const unlock = useCallback(async () => {
    setState("locked");
    if (await verifyBiometric()) setState("open");
  }, []);

  useEffect(() => {
    if (state !== "checking") return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || !(await biometricAvailable())) return setState("open");
      void unlock();
    })();
  }, [state, unlock]);

  // Offer once after the first native sign-in.
  useEffect(() => {
    if (!native || quickUnlockAsked()) return;
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN" && s && !quickUnlockAsked()) {
        void biometricAvailable().then((ok) => ok && setOffer(true));
      }
    });
    return () => data.subscription.unsubscribe();
  }, [native]);

  if (state !== "open") {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-6 bg-background p-8 text-center">
        <Fingerprint className="h-20 w-20 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Sblocca il tuo Gemello</h1>
        {state === "locked" && (
          <div className="flex w-full max-w-xs flex-col gap-3">
            <Button size="lg" onClick={unlock}>Usa Face ID / impronta</Button>
            <Button variant="ghost" onClick={async () => {
              setQuickUnlock(false);
              await supabase.auth.signOut();
              setState("open");
            }}>Accedi in un altro modo</Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {children}
      {offer && (
        <div className="fixed inset-x-3 bottom-24 z-[9998] rounded-2xl border border-border bg-card p-4 shadow-lg">
          <p className="mb-3 text-sm text-foreground">Vuoi entrare la prossima volta con Face ID o impronta?</p>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={async () => {
              if (await verifyBiometric("Attiva l'accesso rapido")) setQuickUnlock(true);
              setOffer(false);
            }}>Attiva</Button>
            <Button variant="outline" className="flex-1" onClick={() => { setQuickUnlock(false); setOffer(false); }}>Non ora</Button>
          </div>
        </div>
      )}
    </>
  );
}
