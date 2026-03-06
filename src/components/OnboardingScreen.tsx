import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Brain, Shield, ChevronRight } from "lucide-react";

const ONBOARDING_KEY = "gemello_onboarding_done";

const slides = [
  {
    icon: Sparkles,
    title: "Benvenuto in Gemello AI",
    description: "Il tuo gemello digitale personale. Preserva la tua identità, i tuoi ricordi e la tua voce per sempre.",
  },
  {
    icon: Brain,
    title: "20+ Funzionalità",
    description: "Chat IA, clonazione vocale, memorie, salute, agenda, promemoria e molto altro — tutto in un'unica app.",
  },
  {
    icon: Shield,
    title: "Sicuro e Privato",
    description: "I tuoi dati sono crittografati e protetti. Designa eredi digitali per il futuro della tua eredità.",
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

const OnboardingScreen = ({ onComplete }: OnboardingScreenProps) => {
  const [current, setCurrent] = useState(0);

  const handleNext = () => {
    if (current < slides.length - 1) {
      setCurrent(current + 1);
    } else {
      localStorage.setItem(ONBOARDING_KEY, "true");
      onComplete();
    }
  };

  const handleSkip = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onComplete();
  };

  const slide = slides[current];
  const Icon = slide.icon;

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center px-8 text-center safe-area-top safe-area-bottom">
      {/* Skip */}
      <button
        onClick={handleSkip}
        className="absolute top-6 right-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        Salta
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
        {slides.map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === current ? "w-8 bg-primary" : "w-2 bg-muted"
            }`}
          />
        ))}
      </div>

      {/* Button */}
      <Button variant="glow" size="lg" onClick={handleNext} className="min-w-[200px] gap-2">
        {current < slides.length - 1 ? "Avanti" : "Inizia"}
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

export { ONBOARDING_KEY };
export default OnboardingScreen;
