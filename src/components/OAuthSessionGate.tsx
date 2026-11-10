import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { completeOAuthReturn, discardOAuthReturn, hasOAuthReturn } from "@/lib/oauthReturn";

/** A slow callback must not mount a signed-out page or restore an older account. */
export default function OAuthSessionGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"pending" | "ready" | "error">(() => hasOAuthReturn() ? "pending" : "ready");
  useEffect(() => {
    if (state !== "pending") return;
    let mounted = true;
    void completeOAuthReturn().then(result => {
      if (mounted) setState(result.status === "error" ? "error" : "ready");
    });
    return () => { mounted = false; };
  }, [state]);

  if (state === "ready") return <>{children}</>;
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 text-center">
      <div className="space-y-4" role="status" aria-live="polite">
        <p className="text-base font-semibold text-foreground">Gemello AGI</p>
        {state === "pending" ? <>
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Accesso in corso…</p>
        </> : <>
          <p className="text-sm text-muted-foreground">Non è stato possibile completare l’accesso.</p>
          <Button onClick={() => { discardOAuthReturn(); window.location.replace("/login"); }}>Riprova l’accesso</Button>
        </>}
      </div>
    </div>
  );
}