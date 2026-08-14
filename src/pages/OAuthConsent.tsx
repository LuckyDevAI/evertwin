import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ShieldCheck, XCircle, Loader2 } from "lucide-react";
import SEOHead from "@/components/SEOHead";

// Typed wrapper around beta supabase.auth.oauth namespace
type OAuthDetails = {
  client?: { name?: string; client_uri?: string; logo_uri?: string };
  redirect_uri?: string;
  scope?: string;
  redirect_url?: string;
  redirect_to?: string;
};
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<{ data: OAuthDetails | null; error: { message: string } | null }>;
  approveAuthorization: (id: string) => Promise<{ data: { redirect_url?: string; redirect_to?: string } | null; error: { message: string } | null }>;
  denyAuthorization: (id: string) => Promise<{ data: { redirect_url?: string; redirect_to?: string } | null; error: { message: string } | null }>;
};
const oauthApi = (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<OAuthDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setError("Parametro authorization_id mancante.");
        return;
      }
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/login?redirect=" + encodeURIComponent(next);
        return;
      }
      const { data, error } = await oauthApi.getAuthorizationDetails(authorizationId);
      if (!active) return;
      if (error) {
        setError(error.message);
        return;
      }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error } = approve
      ? await oauthApi.approveAuthorization(authorizationId)
      : await oauthApi.denyAuthorization(authorizationId);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("Il server di autorizzazione non ha restituito un URL di reindirizzamento.");
      return;
    }
    window.location.href = target;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <SEOHead title="Autorizza connessione" description="Autorizza un'app esterna a collegarsi al tuo account Gemello AGI." path="/.lovable/oauth/consent" noindex />
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-lg space-y-5">
        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {!details && !error && (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Caricamento…
          </div>
        )}

        {details && (
          <>
            <div className="text-center space-y-2">
              <ShieldCheck className="h-10 w-10 text-primary mx-auto" />
              <h1 className="text-xl font-display font-bold">
                Collega {details.client?.name ?? "un'app esterna"} al tuo account
              </h1>
              <p className="text-sm text-muted-foreground">
                Questa app potrà usare gli strumenti di Gemello AGI come te, mentre sei collegato.
              </p>
            </div>

            <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1">
              {details.client?.name && (
                <div><span className="text-muted-foreground">App:</span> <span className="font-medium">{details.client.name}</span></div>
              )}
              {details.redirect_uri && (
                <div className="break-all"><span className="text-muted-foreground">Redirect:</span> {details.redirect_uri}</div>
              )}
              {details.scope && (
                <div><span className="text-muted-foreground">Permessi:</span> {details.scope}</div>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              L'app potrà leggere e modificare solo i tuoi dati (profilo, ricordi, storie, promemoria) nel rispetto delle policy di sicurezza dell'app. Puoi revocare l'accesso in qualsiasi momento.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" disabled={busy} onClick={() => decide(false)}>
                <XCircle className="h-4 w-4 mr-1" /> Rifiuta
              </Button>
              <Button disabled={busy} onClick={() => decide(true)}>
                {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-1" />}
                Approva
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
