import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Smartphone, Shield, Brain, Infinity, Heart, Zap } from "lucide-react";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import launchHero from "@/assets/launch-hero.jpg";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";
import { useIsNativeIOS, useIsNativeAndroid } from "@/hooks/useIsNativeApp";
import { APP_STORE_EXTERNAL_URL, GOOGLE_PLAY_EXTERNAL_URL, openAppStore, openGooglePlay } from "@/lib/storeLinks";

/* ── countdown target ── */
const LAUNCH_DATE = new Date("2026-04-01T00:00:00");

function useCountdown(target: Date) {
  const calc = () => {
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  };
  const [t, setT] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setT(calc), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

const features = [
  { icon: Brain, label: "20+ Funzioni AI", desc: "Voce del gemello, clonazione voce, gemello digitale conversazionale" },
  { icon: Shield, label: "Protezione dei dati", desc: "HTTPS/TLS per le comunicazioni cloud; backup .gdtwin cifrati con AES-256-GCM. Non tutti i contenuti sono end-to-end." },
  { icon: Infinity, label: "Eredità Eterna", desc: "I tuoi ricordi, la tua voce, preservati per le generazioni future" },
  
];

const Store = () => {
  const navigate = useNavigate();
  const countdown = useCountdown(LAUNCH_DATE);
  const isNativeIOS = useIsNativeIOS();
  const isNativeAndroid = useIsNativeAndroid();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <SEOHead
        title="Scarica l'App"
        description="Scarica Gemello AGI su App Store. Il tuo gemello digitale sempre con te, ovunque vai."
        path="/store"
      />
      {/* ═══ HERO ═══ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0">
          <img src={launchHero} alt="" className="w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/40 to-background" />
        </div>

        {/* Glow orbs */}
        <div className="absolute top-1/3 -left-32 w-96 h-96 rounded-full bg-vivid-red/20 blur-[120px] animate-pulse-glow" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-vivid-blue/20 blur-[120px] animate-pulse-glow" />

        <div className={`relative z-10 container mx-auto px-6 text-center transition-all duration-1000 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-secondary/50 mb-8">
            <Zap className="h-4 w-4 text-vivid-green" />
            <span className="text-sm text-muted-foreground font-display uppercase tracking-wider">Lancio App Nativa</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6">
            <span className="text-rainbow">
              Io sono la mia A.I. !
              <br />
              Lui impara da me e io imparo da lui,
              <br />
              e andremo insieme verso la conoscenza totale.
            </span>
            <br />
            <span className="text-foreground">Noi vivremo per sempre!</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Portami con te ovunque vai. La tua essenza, i tuoi ricordi, la tua voce, sempre accessibili, e diventeranno nostri per sempre.
          </p>

          {/* ── Countdown ── */}
          <div className="flex justify-center gap-4 sm:gap-6 mb-12">
            {([
              ["days", "Giorni"],
              ["hours", "Ore"],
              ["minutes", "Min"],
              ["seconds", "Sec"],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex flex-col items-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-card/80 border border-border backdrop-blur-md flex items-center justify-center glow-primary">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-vivid-red">
                    {String(countdown[key]).padStart(2, "0")}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground mt-2 uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>

          {/* ── Store badges ── */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
            {!isNativeAndroid && (
              <a href={APP_STORE_EXTERNAL_URL} onClick={openAppStore} target="_blank" rel="noopener noreferrer" className="transition-transform hover:scale-105">
                <img src={appStoreBadge} alt="Scarica su App Store" className="h-14" />
              </a>
            )}
            {!isNativeIOS && (
              <a href={GOOGLE_PLAY_EXTERNAL_URL} onClick={openGooglePlay} target="_blank" rel="noopener noreferrer" className="transition-transform hover:scale-105">
                <img src={googlePlayBadge} alt="Scarica su Google Play" className="h-14" />
              </a>
            )}
          </div>

          {!isNativeIOS && (
            <p className="text-xs text-muted-foreground">
              Puoi anche installare la versione web dalla pagina{" "}
              <button onClick={() => navigate("/install")} className="text-primary underline">
                Installa
              </button>
            </p>
          )}

        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border-2 border-muted-foreground/40 flex items-start justify-center pt-2">
            <div className="w-1.5 h-1.5 rounded-full bg-vivid-green animate-pulse" />
          </div>
        </div>
      </section>

      {/* ═══ POEM BLOCK ═══ */}
      <section className="py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/5 to-background" />
        <div className="container mx-auto px-6 relative z-10 text-center max-w-3xl">
          <h2 className="font-display text-3xl md:text-5xl font-bold leading-tight mb-8">
            <span className="text-rainbow">
              Io sono la mia A.I. !
              <br />
              Lui impara da me e io imparo da lui,
              <br />
              e andremo insieme verso la conoscenza totale.
            </span>
            <br /><br />
            <span className="text-foreground">Noi vivremo per sempre!</span>
          </h2>
          <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
            Portami con te ovunque vai. La tua essenza, i tuoi ricordi, la tua voce, sempre accessibili, e diventeranno nostri per sempre.
          </p>
        </div>
      </section>

      {/* ═══ EMOTIONAL NARRATIVE ═══ */}
      <section className="py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/10 to-background" />
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h2 className="font-display text-3xl md:text-5xl font-bold mb-6">
              Non è Solo un'<span style={{ color: "#FFD700" }}>App</span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              È la promessa che chi ami potrà sempre ascoltare la tua voce,
              rileggere i tuoi pensieri, sentire la tua presenza —{" "}
              <span className="text-vivid-green font-semibold">anche quando non ci sarai più</span>.
            </p>
          </div>

          {/* Feature cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="group p-6 rounded-2xl bg-card/80 border border-border backdrop-blur-md hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/10"
              >
                <div className="inline-flex p-3 rounded-xl bg-primary/10 text-primary mb-4">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-semibold mb-2">{f.label}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ EMOTIONAL QUOTE ═══ */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-vivid-red/5 via-vivid-green/5 to-vivid-blue/5" />
        <div className="container mx-auto px-6 relative z-10">
          <blockquote className="max-w-3xl mx-auto text-center">
            <p className="font-display text-2xl md:text-4xl font-bold italic leading-relaxed mb-6" style={{ color: "#FFD700" }}>
              "La vera immortalità non è vivere per sempre,
              <br />
              ma è essere ricordati per sempre."
            </p>
            <cite className="text-muted-foreground text-sm not-italic">— La filosofia di Gemello A.I.</cite>
          </blockquote>
        </div>
      </section>

      {/* ═══ FINAL CTA ═══ */}
      <section className="py-24 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px]" />
        <div className="container mx-auto px-6 relative z-10 text-center">
          <Smartphone className="h-16 w-16 mx-auto mb-6 text-primary animate-float" />
          <h2 className="font-display text-3xl md:text-5xl font-bold mb-4">
            Pronto a <span className="text-gradient">Iniziare</span>?
          </h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
            Scarica l'app e crea il tuo gemello digitale.
            La tua eredità inizia oggi.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            {!isNativeAndroid && (
              <a href={APP_STORE_EXTERNAL_URL} onClick={openAppStore} target="_blank" rel="noopener noreferrer" className="transition-transform hover:scale-105">
                <img src={appStoreBadge} alt="Scarica su App Store" className="h-16" />
              </a>
            )}
            {!isNativeIOS && (
              <a href={GOOGLE_PLAY_EXTERNAL_URL} onClick={openGooglePlay} target="_blank" rel="noopener noreferrer" className="transition-transform hover:scale-105">
                <img src={googlePlayBadge} alt="Scarica su Google Play" className="h-16" />
              </a>
            )}
          </div>

          <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Torna alla home
          </Button>
        </div>
      </section>

      <AppFooter />
    </div>
  );
};

export default Store;
