import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface Props {
  documentKey: string;
  documentLabel: string;
}

const STORAGE_PREFIX = "eterny_legal_accepted_";

const LegalAcceptanceButtons = ({ documentKey, documentLabel }: Props) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<"accept" | "decline" | null>(null);
  const [alreadyAccepted, setAlreadyAccepted] = useState<boolean>(
    typeof window !== "undefined" &&
      localStorage.getItem(`${STORAGE_PREFIX}${documentKey}`) === "1"
  );

  const storageKey = `${STORAGE_PREFIX}${documentKey}`;

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("legal_acceptances")
        .select("id")
        .eq("user_id", session.user.id)
        .eq("document_key", documentKey)
        .maybeSingle();
      if (data) {
        setAlreadyAccepted(true);
        localStorage.setItem(storageKey, "1");
      }
    })();
  }, [documentKey, storageKey]);

  const handleAccept = async () => {
    setLoading("accept");
    try {
      localStorage.setItem(storageKey, "1");
      localStorage.setItem(storageKey + "_at", new Date().toISOString());

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { error } = await supabase
          .from("legal_acceptances")
          .upsert(
            {
              user_id: session.user.id,
              document_key: documentKey,
              document_label: documentLabel,
              version: "1",
              user_agent: navigator.userAgent,
            },
            { onConflict: "user_id,document_key" }
          );
        if (error) {
          console.warn("legal_acceptances upsert failed:", error);
          toast.error("Errore nel salvare l'accettazione. Riprova.");
          return;
        }
        try {
          await supabase.functions.invoke("send-terms-email", {
            body: { documentKey, documentLabel },
          });
        } catch (e) {
          console.warn("send-terms-email failed:", e);
        }
        toast.success(`${documentLabel} accettato.`);
        navigate("/home");
      } else {
        toast.success(`${documentLabel} accettato.`);
        navigate("/");
      }
      setAlreadyAccepted(true);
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
        await supabase
          .from("legal_acceptances")
          .delete()
          .eq("user_id", session.user.id)
          .eq("document_key", documentKey);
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
        <Button variant="outline" onClick={handleDecline} disabled={loading !== null} className="flex-1">
          {loading === "decline" ? <Loader2 className="h-4 w-4 animate-spin" /> : (<><X className="h-4 w-4 mr-2" />Non Accetto</>)}
        </Button>
        <Button variant="glow" onClick={handleAccept} disabled={loading !== null} className="flex-1">
          {loading === "accept" ? <Loader2 className="h-4 w-4 animate-spin" /> : (<><Check className="h-4 w-4 mr-2" />Accetto</>)}
        </Button>
      </div>
    </div>
  );
};

export default LegalAcceptanceButtons;
