import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, Brain, Shield, ChevronRight } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

const ONBOARDING_KEY = "gemello_onboarding_done";
const EULA_KEY = "gemello_eula_accepted";

const onboardingI18n: Record<string, { skip: string; next: string; start: string; eulaLabel: string; eulaLink: string }> = {
  it: {
    skip: "Salta",
    next: "Avanti",
    start: "Inizia",
    eulaLabel: "Ho letto e accetto i ",
    eulaLink: "Termini di Servizio (EULA)",
  },
  en: {
    skip: "Skip",
    next: "Next",
    start: "Get Started",
    eulaLabel: "I have read and accept the ",
    eulaLink: "Terms of Service (EULA)",
  },
};

const slideContent: Record<string, { title: string; description: string }[]> = {
  it: [
    { title: "Benvenuto in Gemello AGI", description: "Il tuo gemello digitale personale. Preserva la tua identità, i tuoi ricordi e la tua voce per sempre." },
    { title: "20+ Funzionalità", description: "Chat IA, clonazione vocale, memorie, salute, agenda, promemoria e molto altro — tutto in un'unica app." },
    { title: "Sicuro e Privato", description: "I tuoi dati sono crittografati e protetti. Designa eredi digitali per il futuro della tua eredità." },
  ],
  en: [
    { title: "Welcome to Gemello AGI", description: "Your personal digital twin. Preserve your identity, memories and voice forever." },
    { title: "20+ Features", description: "AI chat, voice cloning, memories, health, agenda, reminders and more — all in one app." },
    { title: "Safe & Private", description: "Your data is encrypted and protected. Designate digital heirs for the future of your legacy." },
  ],
};

const icons = [Sparkles, Brain, Shield];

interface OnboardingScreenProps {
  onComplete: () => void;
}

const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const { currentLanguage } = useLanguage();
  const lang = currentLanguage === "it" ? "it" : "en";
  const i18n = onboardingI18n[lang];
  const content = slideContent[lang];

  const [current, setCurrent] = useState(0);
  const [eulaAccepted, setEulaAccepted] = useState(false);

  const isLast = current === content.length - 1;

  const handleNext = () => {
    if (!isLast) {
      setCurrent(current + 1);
    } else {
      localStorage.setItem(ONBOARDING_KEY, "true");
      if (eulaAccepted) localStorage.setItem(EULA_KEY, "true");
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onComplete();
  };

  const slide = content[current];
  const Icon = icons[current];

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center px-8 text-center safe-area-top safe-area-bottom">
      {/* Skip */}
      <button
        onClick={handleSkip}
        className="absolute top-6 right-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        {i18n.skip}
      </button>

      {/* Icon */}
      <div className="w-24 h-24 rounded-3xl bg-gradient-primary flex items-center justify-center mb-8 animate-float">
        <Icon className="h-12 w-12 text-primary-foreground" />
      </div>

      {/* Content */}
      <h1 className="text-2xl font-bold text-foreground mb-3">{slide.title}</h1>
      <p className="text-muted-foreground max-w-sm leading-relaxed mb-12">{slide.description}</p>

      {/* Dots */}
      <div className="flex gap-2 mb-8">
        {content.map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === current ? "w-8 bg-primary" : "w-2 bg-muted"
            }`}
          />
        ))}
      </div>

      {/* EULA Checkbox — only on last slide */}
      {isLast && (
        <div className="flex items-start gap-3 mb-6 max-w-sm text-left">
          <Checkbox
            id="eula-accept"
            checked={eulaAccepted}
            onCheckedChange={(c) => setEulaAccepted(Boolean(c))}
            className="mt-0.5"
          />
          <label htmlFor="eula-accept" className="text-sm text-muted-foreground leading-snug cursor-pointer">
            {i18n.eulaLabel}
            <a href="/privacy-eula#eula" target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">
              {i18n.eulaLink}
            </a>
          </label>
        </div>
      )}

      {/* Button */}
      <Button
        variant="glow"
        size="lg"
        onClick={handleNext}
        disabled={isLast && !eulaAccepted}
        className="min-w-[200px] gap-2"
      >
        {!isLast ? i18n.next : i18n.start}
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

export { ONBOARDING_KEY, EULA_KEY };
export default OnboardingScreen;
