import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Sparkles } from "lucide-react";
import { AI_CONSENT_KEY, getAIConsent, setAIConsent } from "@/lib/aiConsent";

/**
 * Global one-time AI data-sharing consent dialog.
 * Required by Apple App Review guidelines 5.1.1(i) and 5.1.2(i):
 * the user must be informed of which data is shared, with whom,
 * and must explicitly grant permission before the first transfer
 * to a third-party AI provider.
 */
const AIConsentDialog = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const requestOpen = () => {
      if (getAIConsent() === "unset") setOpen(true);
    };
    window.addEventListener("eterny:ai-consent-request", requestOpen);
    // Show on first load too, so users see the disclosure before they
    // even try an AI feature.
    if (getAIConsent() === "unset") {
      // Defer to avoid clashing with the splash/onboarding overlays.
      const t = window.setTimeout(() => {
        if (!localStorage.getItem(AI_CONSENT_KEY)) setOpen(true);
      }, 1500);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener("eterny:ai-consent-request", requestOpen);
      };
    }
    return () => window.removeEventListener("eterny:ai-consent-request", requestOpen);
  }, []);

  const accept = () => {
    setAIConsent(true);
    setOpen(false);
  };
  const decline = () => {
    setAIConsent(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) decline(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Consenso all'uso dell'intelligenza artificiale
          </DialogTitle>
          <DialogDescription>
            Prima di utilizzare le funzioni AI dell'app, leggi e accetta
            quanto segue.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm text-foreground leading-relaxed">
          <p>
            Alcune funzioni (Chat con il Gemello, F.A.Q. intelligente,
            Agenda AI, Avvocato AI, Tips, Dieta Smart, traduzioni e
            assistenti vocali) inviano i tuoi <strong>messaggi di testo,
            domande, prompt e trascrizioni vocali</strong> a fornitori di
            intelligenza artificiale di terze parti per generare la risposta.
          </p>

          <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2">
            <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
              Quali dati vengono inviati
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li>Il testo che scrivi o detti nella funzione AI scelta.</li>
              <li>Il contesto strettamente necessario (es. titolo dell'attività).</li>
              <li>Nessun dato sanitario, biometrico vocale o file privato.</li>
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2">
            <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
              A chi vengono inviati
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li>
                <strong>Lovable AI Gateway</strong> (E.T. – Eterny Twin / Lovable),
                che inoltra la richiesta al modello selezionato.
              </li>
              <li>
                <strong>Google</strong> – modelli Gemini (es. Gemini 3 Flash, Gemini 2.5).
              </li>
              <li>
                <strong>OpenAI</strong> – modelli GPT (quando esplicitamente selezionati).
              </li>
            </ul>
            <p className="text-xs text-muted-foreground">
              I fornitori trattano i dati solo per generare la risposta e
              applicano standard di protezione equivalenti a quelli previsti dal GDPR.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            Puoi revocare il consenso in qualsiasi momento dalle Impostazioni
            dell'app. Senza consenso, le funzioni AI saranno disattivate ma
            potrai continuare a usare tutte le altre funzionalità.
            Maggiori dettagli nella nostra{" "}
            <a href="/privacy-eula#privacy" className="text-primary underline">
              Informativa sulla Privacy
            </a>.
          </p>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={decline} className="w-full sm:w-auto">
            Rifiuta
          </Button>
          <Button onClick={accept} className="w-full sm:w-auto">
            <ShieldCheck className="h-4 w-4 mr-1" /> Accetto e continuo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AIConsentDialog;
