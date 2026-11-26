import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Images, CalendarCheck, Users, ShieldCheck, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DigitalTwinVisual from "./DigitalTwinVisual";
import { useLanguage } from "@/hooks/useLanguage";
import { translations } from "@/i18n/translations";

const HeroSection = () => {
  const { t, currentLanguage } = useLanguage();
  const navigate = useNavigate();

  // La quarta riga del titolo esiste solo nelle lingue che la definiscono (it/en):
  // le altre lingue restano su tre righe, senza cadere nel fallback italiano.
  const heroTitleLine4 = translations[currentLanguage]?.["hero.title.4"] ?? "";

  const paths = [
    {
      icon: Images,
      title: t("hero.path.memories.title"),
      desc: t("hero.path.memories.desc"),
      to: "/home?tab=photo",
      color: "rgb(255,5,3)",
    },
    {
      icon: CalendarCheck,
      title: t("hero.path.assistant.title"),
      desc: t("hero.path.assistant.desc"),
      to: "/home?tab=agenda",
      color: "rgb(5,255,3)",
    },
    {
      icon: Users,
      title: t("hero.path.legacy.title"),
      desc: t("hero.path.legacy.desc"),
      to: "/home?tab=heirs",
      color: "rgb(3,5,255)",
    },
  ];

  const guarantees = [
    t("hero.guarantee.export"),
    t("hero.guarantee.format"),
    t("hero.guarantee.heirs"),
    t("hero.guarantee.delete"),
  ];

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background Grid */}
      <div className="absolute inset-0 grid-pattern opacity-50" />

      {/* Gradient Orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-vivid-red/20 blur-[100px] animate-pulse-glow" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-vivid-blue/20 blur-[100px] animate-pulse-glow" />

      <div className="container mx-auto px-6 relative z-10 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-secondary/50 mb-6">
              <span className="h-2 w-2 rounded-full bg-vivid-green animate-pulse" />
              <span className="text-sm text-muted-foreground">{t('hero.badge')}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold leading-tight mb-6">
              <span className="block">{t('hero.title.1')}</span>
              <span className="block text-gradient">{t('hero.title.2')}</span>
              <span className="block text-2xl sm:text-3xl md:text-4xl">{t('hero.title.3')}</span>
              {heroTitleLine4 && (
                <span className="block text-2xl sm:text-3xl md:text-4xl">{heroTitleLine4}</span>
              )}
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground mb-8 max-w-xl mx-auto lg:mx-0">
              {t('hero.description')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button variant="glow" size="xl" onClick={() => navigate("/login")}>
                {t('hero.cta.demo')}
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="xl" onClick={() => navigate("/explore?demo=1")}>
                <Play className="h-5 w-5" />
                {t('hero.cta.demoTour')}
              </Button>
            </div>

            <div className="mt-4 flex justify-center lg:justify-start">
              <Button
                size="xl"
                className="w-full sm:w-auto bg-foreground text-background hover:bg-foreground/90 font-semibold"
                onClick={() => navigate("/login")}
              >
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                </svg>
                Hai già un account? Accedi
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 justify-center lg:justify-start">
              <Button variant="ghost" size="sm" onClick={() => navigate("/explore")}>
                Prova senza account
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/i-miei-dati")}>
                <ShieldCheck className="h-4 w-4" />
                {t('hero.trust.link')}
              </Button>
            </div>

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

        {/* Tre percorsi principali */}
        <div className="grid gap-4 sm:grid-cols-3 mt-14">
          {paths.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.title}
                type="button"
                onClick={() => navigate(p.to)}
                className="text-left rounded-2xl border border-border bg-secondary/40 p-5 transition-all hover:border-primary/50 hover:bg-secondary/60 active:scale-[0.98]"
              >
                <span
                  className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-[26%]"
                  style={{ background: p.color, boxShadow: `0 8px 20px -8px ${p.color}` }}
                >
                  <Icon className="h-5 w-5 text-background" />
                </span>
                <h2 className="font-display text-lg font-bold mb-1">{p.title}</h2>
                <p className="text-sm text-muted-foreground">{p.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Garanzie concrete al posto della promessa di immortalità */}
        <ul className="grid gap-2 sm:grid-cols-2 mt-8 max-w-3xl mx-auto lg:mx-0">
          {guarantees.map((g) => (
            <li key={g} className="flex items-start gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 mt-0.5 text-vivid-green shrink-0" />
              <span>{g}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default HeroSection;
