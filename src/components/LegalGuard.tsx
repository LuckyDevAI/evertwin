import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Documenti che devono essere obbligatoriamente accettati prima
 * di accedere alle funzioni principali (Home, dashboard, ecc).
 */
export const REQUIRED_LEGAL_DOCS: { key: string; path: string }[] = [
  { key: "privacy-eula", path: "/privacy-eula" },
  { key: "csae-policy", path: "/csae-policy" },
];

interface Props {
  children: React.ReactNode;
}

/**
 * Verifica sul backend (tabella legal_acceptances) che l'utente
 * autenticato abbia accettato tutti i documenti richiesti.
 * In caso contrario reindirizza alla pagina del primo documento mancante.
 */
const LegalGuard = ({ children }: Props) => {
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [missingPath, setMissingPath] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        if (mounted) setLoading(false);
        return; // non autenticato: lascia che altri guard gestiscano
      }
      const { data, error } = await supabase
        .from("legal_acceptances")
        .select("document_key")
        .eq("user_id", session.user.id);

      if (error) {
        console.warn("LegalGuard fetch failed:", error);
        if (mounted) setLoading(false);
        return;
      }

      const accepted = new Set((data ?? []).map((r) => r.document_key));
      const missing = REQUIRED_LEGAL_DOCS.find((d) => !accepted.has(d.key));
      if (mounted) {
        setMissingPath(missing ? missing.path : null);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (missingPath) {
    return <Navigate to={missingPath} replace state={{ legalGate: true }} />;
  }

  return <>{children}</>;
};

export default LegalGuard;
