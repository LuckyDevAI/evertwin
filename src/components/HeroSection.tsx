import { Button } from "@/components/ui/button";
import { ArrowRight, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DigitalTwinVisual from "./DigitalTwinVisual";
import { useLanguage } from "@/hooks/useLanguage";

const HeroSection = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background Grid */}
      <div className="absolute inset-0 grid-pattern opacity-50" />
      
      {/* Gradient Orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-vivid-red/20 blur-[100px] animate-pulse-glow" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-vivid-blue/20 blur-[100px] animate-pulse-glow" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-secondary/50 mb-6">
              <span className="h-2 w-2 rounded-full bg-vivid-green animate-pulse" />
              <span className="text-sm text-muted-foreground">{t('hero.badge')}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              {t('hero.title.1')}{" "}
              <span className="text-gradient">{t('hero.title.2')}</span>
              <br />
              {t('hero.title.3')}
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground mb-8 max-w-xl mx-auto lg:mx-0">
              {t('hero.description')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button variant="glow" size="xl" onClick={() => navigate("/login")}>
                {t('hero.cta.demo')}
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="xl" onClick={() => navigate("/explore")}>
                <Play className="h-5 w-5" />
                Prova senza account
              </Button>
            </div>

            <p className="text-sm text-muted-foreground mt-4 text-center lg:text-left">
              20+ Funzioni AI e tante altre in arrivo. Abbonati subito per avere tutte le novità.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-border/50">
              <div>
                <div className="font-display text-3xl font-bold text-vivid-red">99.9%</div>
                <div className="text-sm text-muted-foreground">{t('hero.stat.accuracy')}</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-vivid-green">5010+</div>
                <div className="text-sm text-muted-foreground">{t('hero.stat.clients')}</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-vivid-blue">24/7</div>
                <div className="text-sm text-muted-foreground">{t('hero.stat.monitoring')}</div>
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="relative">
            <DigitalTwinVisual />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
