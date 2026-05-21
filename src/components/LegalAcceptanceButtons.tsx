import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface Props {
  /** Identifier of the document being accepted, e.g. "eula", "privacy", "csae" */
  documentKey: string;
  /** Human-readable label shown in toasts, e.g. "EULA", "Privacy Policy" */
  documentLabel: string;
}

const STORAGE_PREFIX = "eterny_legal_accepted_";

/**
 * Reusable acceptance footer for legal pages (EULA, Privacy, Terms, CSAE…).
 * - "Accetto"  → stores acceptance in localStorage, fires confirmation email
 *                if the user is authenticated, then returns to /home (or / for guests).
 * - "Non Accetto" → signs the user out (if logged in) and returns to landing.
 */
const LegalAcceptanceButtons = ({ documentKey, documentLabel }: Props) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<"accept" | "decline" | null>(null);

  const storageKey = `${STORAGE_PREFIX}${documentKey}`;
  const alreadyAccepted =
    typeof window !== "undefined" && localStorage.getItem(storageKey) === "1";

  const handleAccept = async () => {
    setLoading("accept");
    try {
      localStorage.setItem(storageKey, new Date().toISOString());
      localStorage.setItem(storageKey + "_v", "1");
      // legacy boolean flag for older code paths
      localStorage.setItem(storageKey, "1");

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        try {
          await supabase.functions.invoke("send-terms-email", {
            body: { documentKey, documentLabel },
          });
        } catch (e) {
          console.warn("send-terms-email failed:", e);
        }
        toast.success(`${documentLabel} accettato. Email di conferma inviata.`);
        navigate("/home");
      } else {
        toast.success(`${documentLabel} accettato.`);
        navigate("/");
      }
    } finally {
      setLoading(null);
    }
  };

  const handleDecline = async () => {
    setLoading("decline");
    try {
      localStorage.removeItem(storageKey);
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await supabase.auth.signOut().catch(() => {});
        toast.message(`${documentLabel} non accettato. Sei stato disconnesso.`);
      } else {
        toast.message(`${documentLabel} non accettato.`);
      }
      navigate("/");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="mt-10 mb-8 border border-border rounded-xl p-6 bg-card/50">
      <h3 className="text-lg font-semibold mb-2">Accettazione</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Per continuare a utilizzare il servizio, conferma di aver letto e accettato il documento{" "}
        <strong>{documentLabel}</strong>.
        {alreadyAccepted && (
          <span className="block mt-1 text-xs text-green-500">
            ✓ Hai già accettato questo documento.
          </span>
        )}
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Button
          variant="outline"
          onClick={handleDecline}
          disabled={loading !== null}
          className="flex-1"
        >
          {loading === "decline" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <X className="h-4 w-4 mr-2" />
              Non Accetto
            </>
          )}
        </Button>
        <Button
          variant="glow"
          onClick={handleAccept}
          disabled={loading !== null}
          className="flex-1"
        >
          {loading === "accept" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Check className="h-4 w-4 mr-2" />
              Accetto
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default LegalAcceptanceButtons;
