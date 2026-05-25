import { useEffect, useState } from "react";
import { Sparkles, ShieldCheck, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAIConsent, setAIConsent, type AIConsentState } from "@/lib/aiConsent";

/**
 * Visible AI consent control. Lets the user grant or revoke at any time —
 * required by Apple App Review so the reviewer can always reach the
 * consent gate without re-installing the app.
 */
const AIConsentToggle = () => {
  const [state, setState] = useState<AIConsentState>(getAIConsent());

  useEffect(() => {
    const onChange = () => setState(getAIConsent());
    window.addEventListener("eterny:ai-consent-changed", onChange);
    return () => window.removeEventListener("eterny:ai-consent-changed", onChange);
  }, []);

  const granted = state === "granted";

  return (
    <div className="rounded-lg border border-border bg-secondary/40 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-semibold text-sm">Funzioni AI (Avvocato AI, Tips, Chat, traduzioni…)</p>
          <p className="text-xs text-muted-foreground mt-1">
            Stato attuale:{" "}
            <span className={granted ? "text-green-500 font-medium" : "text-amber-500 font-medium"}>
              {granted ? "Attivo" : state === "denied" ? "Disattivato" : "Non impostato"}
            </span>
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Quando attivo, i tuoi messaggi vengono inviati ai provider AI (Lovable AI Gateway, Google Gemini, OpenAI) solo per generare la risposta. Puoi revocare il consenso in qualsiasi momento.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        {granted ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAIConsent(false)}
            className="gap-2"
          >
            <ShieldOff className="h-4 w-4" /> Disattiva AI
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={() => setAIConsent(true)}
            className="gap-2"
          >
            <ShieldCheck className="h-4 w-4" /> Attiva AI
          </Button>
        )}
      </div>
    </div>
  );
};

export default AIConsentToggle;
