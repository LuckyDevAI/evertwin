import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Images, CalendarCheck, Users, ShieldCheck, ArrowRight, ArrowLeft, X, Mic, Check,
} from "lucide-react";

const DEMO_KEY = "gemelloGuidedDemo";

/** Contenuti finti, solo sul dispositivo: nessuna scrittura sul backend. */
const sampleData = {
  memory: {
    title: "Vacanza a Cefalù, agosto 1998",
    note: "Papà che insegna a nuotare, il gelato al pistacchio, la foto sul molo.",
  },
  voice: {
    title: "Nota vocale d'esempio (0:12)",
    note: "«Ciao, sono io. Se stai ascoltando questo messaggio, cerca la scatola blu in soffitta.»",
  },
  heir: {
    title: "Erede d'esempio: Giulia",
    note: "Accesso ai ricordi di famiglia, attivabile solo dopo la tua conferma o dopo 12 mesi di inattività.",
  },
};

const steps = [
  {
    icon: Images,
    title: "Ricordi",
    lead: "Carichi una foto, scrivi due righe, ed è archiviata per sempre e ritrovabile.",
    sample: sampleData.memory,
    color: "rgb(255,5,3)",
  },
  {
    icon: Mic,
    title: "Gemello digitale",
    lead: "Detti una nota, il gemello digitale la trascrive, la organizza e te la ricorda al momento giusto.",
    sample: sampleData.voice,
    color: "rgb(5,255,3)",
  },
  {
    icon: Users,
    title: "Eredità digitale",
    lead: "Scegli chi accede, a cosa e da quando. Puoi revocare tutto in un tocco.",
    sample: sampleData.heir,
    color: "rgb(3,5,255)",
  },
];

interface GuidedDemoProps {
  onClose: () => void;
}

const GuidedDemo = ({ onClose }: GuidedDemoProps) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // Contenuti d'esempio salvati solo in locale, cancellati all'uscita.
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify({ active: true, sampleData }));
    } catch { /* ignore */ }
    return () => {
      try { localStorage.removeItem(DEMO_KEY); } catch { /* ignore */ }
    };
  }, []);

  const exitDemo = () => {
    try { localStorage.removeItem(DEMO_KEY); } catch { /* ignore */ }
    onClose();
  };

  const current = steps[step];
  const Icon = current.icon;
  const isLast = step === steps.length - 1;

  return (
    <section
      className="rounded-2xl border border-primary/30 bg-secondary/40 p-5 space-y-4"
      aria-label="Demo guidata con contenuti d'esempio"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Demo guidata · passo {step + 1} di {steps.length}
          </p>
          <h2 className="font-display text-xl font-bold">{current.title}</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={exitDemo}>
          <X className="h-4 w-4" />
          Esci dalla demo
        </Button>
      </div>

      <div className="flex items-start gap-3">
        <span
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[26%]"
          style={{ background: current.color, boxShadow: `0 8px 20px -8px ${current.color}` }}
        >
          <Icon className="h-5 w-5 text-background" />
        </span>
        <p className="text-sm text-muted-foreground">{current.lead}</p>
      </div>

      <div className="rounded-xl border border-border bg-background/60 p-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
          Contenuto d'esempio
        </p>
        <p className="font-semibold text-sm mb-1">{current.sample.title}</p>
        <p className="text-sm text-muted-foreground">{current.sample.note}</p>
      </div>

      <ul className="space-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <Check className="h-3.5 w-3.5 text-vivid-green" />
          Dati finti, salvati solo su questo dispositivo
        </li>
        <li className="flex items-center gap-2">
          <Check className="h-3.5 w-3.5 text-vivid-green" />
          Niente account, niente invio a servizi esterni
        </li>
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setStep(s => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          Indietro
        </Button>
        {!isLast ? (
          <Button variant="glow" size="sm" onClick={() => setStep(s => s + 1)}>
            Avanti
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="glow" size="sm" onClick={() => navigate("/login")}>
            Inizia gratis
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => navigate("/i-miei-dati")}>
          <ShieldCheck className="h-4 w-4" />
          Dove vivono i miei dati?
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate("/home?tab=agenda")}>
          <CalendarCheck className="h-4 w-4" />
          Vai al gemello digitale
        </Button>
      </div>
    </section>
  );
};

export default GuidedDemo;
