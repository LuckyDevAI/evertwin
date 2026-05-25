import { useEffect, useState, ReactNode } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAIConsent, setAIConsent, AIConsentState } from "@/lib/aiConsent";

/**
 * Inline visible consent gate for AI features.
 * Required for Apple App Review 5.1.1(i)/5.1.2(i): users must always
 * have a clear, in-context way to enable AI access without hunting
 * through settings or relying on a modal that may be dismissed.
 */
interface Props {
  featureName: string; // e.g. "Avvocato AI"
  children: ReactNode;
}

const AIConsentGate = ({ featureName, children }: Props) => {
  const [state, setState] = useState<AIConsentState>(() => getAIConsent());

  useEffect(() => {
    const onChanged = () => setState(getAIConsent());
    window.addEventListener("eterny:ai-consent-changed", onChanged);
    return () => window.removeEventListener("eterny:ai-consent-changed", onChanged);
  }, []);

  if (state === "granted") return <>{children}</>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-primary/40 bg-primary/5 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-bold text-base">Attiva l'AI per usare {featureName}</h3>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Per utilizzare <strong>{featureName}</strong> devi prima dare il consenso
          all'invio dei tuoi messaggi ai fornitori di intelligenza artificiale
          (Lovable AI Gateway, Google Gemini, OpenAI). Nessun dato sanitario
          o file privato viene mai inviato. Puoi revocare il consenso in
          qualsiasi momento da <strong>Profilo → Impostazioni</strong>.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            onClick={() => setAIConsent(true)}
            className="w-full sm:w-auto"
          >
            <ShieldCheck className="h-4 w-4 mr-1" />
            Attiva AI e continua
          </Button>
          <Button
            variant="outline"
            onClick={() => window.open("/privacy-eula#privacy", "_blank")}
            className="w-full sm:w-auto"
          >
            Leggi l'informativa
          </Button>
        </div>
        {state === "denied" && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Hai precedentemente rifiutato il consenso. Tocca "Attiva AI e continua" per abilitarlo ora.
          </p>
        )}
      </div>
    </div>
  );
};

export default AIConsentGate;
