import { Button } from "@/components/ui/button";
import { Globe, Shield, Clock, Usb, HardDrive, Users, Brain, Infinity as InfinityIcon, Sparkles, Check, Star } from "lucide-react";
import heroBanner from "@/assets/gemini-hero-transparent-v3.png.asset.json";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";
import { functionIcons3d } from "@/lib/functionIcons3d";
import {
  APP_STORE_EXTERNAL_URL,
  GOOGLE_PLAY_EXTERNAL_URL,
  openAppStore,
  openGooglePlay,
} from "@/lib/storeLinks";

const pillars = [
  {
    icon: Globe,
    title: "Accessibile Ovunque",
    desc: "Il tuo gemello digitale sarà sempre raggiungibile da qualsiasi parte del mondo.",
  },
  {
    icon: Shield,
    title: "Protetto e Sicuro",
    desc: "Crittografia AES-256 per garantire l'integrità e la privacy dei tuoi dati.",
  },
  {
    icon: Clock,
    title: "Per Sempre",
    desc: "Archiviazione permanente e export su USB-C per i tuoi eredi.",
  },
];

const extras = [
  { icon: Usb, title: "Export Criptato USB-C", desc: "Salva tutti i tuoi dati criptati su chiavetta USB" },
  { icon: HardDrive, title: "Salva su Disco Fisso", desc: "Archivia i tuoi dati criptati su disco esterno" },
  { icon: Users, title: "Gestione Eredi", desc: "Autorizza chi potrà accedere ai tuoi dati" },
];

const StoreButtons = ({ size = "lg" }: { size?: "lg" | "md" }) => (
  <div className="flex flex-wrap items-center justify-center gap-4">
    <a
      href={APP_STORE_EXTERNAL_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={openAppStore}
      aria-label="Scarica Gemello 3AI su App Store"
      className="transition-transform hover:scale-105 active:scale-95"
    >
      <img
        src={appStoreBadge}
        alt="Scarica Gemello 3AI su Apple App Store"
        className={size === "lg" ? "h-14 w-auto" : "h-12 w-auto"}
        loading="lazy"
      />
    </a>
    <a
      href={GOOGLE_PLAY_EXTERNAL_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={openGooglePlay}
      aria-label="Scarica Gemello 3AI su Google Play"
      className="transition-transform hover:scale-105 active:scale-95"
    >
      <img
        src={googlePlayBadge}
        alt="Scarica Gemello 3AI su Google Play"
        className={size === "lg" ? "h-14 w-auto" : "h-12 w-auto"}
        loading="lazy"
      />
    </a>
  </div>
);

const Download = () => {
  const scrollToStores = () => {
    document.getElementById("scarica")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        title="Download – Prova Gratis il Tuo Gemello Digitale"
        description="Scarica Gemello 3AI su App Store e Google Play. Prova gratis: crea il tuo gemello digitale, preserva ricordi e voce con crittografia AES-256, per sempre."
        path="/download"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Gemello 3AI",
          operatingSystem: "iOS, Android",
          applicationCategory: "LifestyleApplication",
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        }}
      />

      {/* HERO */}
      <header className="relative overflow-hidden">
        <img
          src={heroBanner.url}
          alt="Gemello 3AI - la tua AI sei tu, vivremo per sempre"
          className="w-full h-auto object-cover"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </header>

      <main>
        {/* CLAIM + CTA PRINCIPALE */}
        <section className="px-4 pt-8 pb-12 text-center max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" /> Tecnologia Digital Twin
          </span>

          <h1 className="mt-5 text-3xl sm:text-5xl font-bold leading-tight">
            Il Tuo Gemello Digitale
            <br />
            <span className="text-rainbow">Vivrà per Sempre</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-muted-foreground">
            Crea una versione digitale di te stesso che rimarrà accessibile per le generazioni future.
            La tua conoscenza, la tua essenza, i tuoi ricordi, preservati per l'eternità.
          </p>

          {/* PROVA GRATIS - enfasi */}
          <div className="mt-8 rounded-3xl border-2 border-primary/50 bg-gradient-to-b from-primary/15 to-transparent p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Scegli il tuo piano</p>
            <p className="mt-2 text-3xl sm:text-5xl font-extrabold text-rainbow">PROVA GRATIS</p>
            <p className="mt-3 text-muted-foreground">
              Inizia gratis, poi scegli il piano perfetto per le tue esigenze.
            </p>
            <ul className="mt-5 grid gap-2 text-sm sm:text-base text-left sm:text-center sm:grid-cols-3">
              {["Nessun costo iniziale", "Tutte le funzioni AI", "Disdici quando vuoi"].map((t) => (
                <li key={t} className="flex items-center gap-2 sm:justify-center">
                  <Check className="h-4 w-4 text-primary shrink-0" /> {t}
                </li>
              ))}
            </ul>
            <Button size="lg" className="mt-6 w-full sm:w-auto text-base font-bold" onClick={scrollToStores}>
              Scarica e prova gratis
            </Button>
          </div>

          {/* FUNZIONI DEL GEMELLO — riferimento UI dallo screen */}
          <div className="mt-8 rounded-3xl border border-border bg-card/60 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                20+ attive
              </span>
              <span className="inline-flex items-center justify-center rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                decine in arrivo
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-center">
              Decine di funzioni attive e decine in arrivo
            </h2>
            <p className="mt-2 text-center text-muted-foreground">
              Tutto controllato da te e dal tuo Gemello Digitale.
            </p>

            <div className="mt-6 grid grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: "Avvocato AI", icon: functionIcons3d["Avvocato AI"] },
                { label: "Scacchi", icon: functionIcons3d["Scacchi"] },
                { label: "Avi e Prole", icon: functionIcons3d["Avi e Prole"] },
                { label: "AI in locale", icon: functionIcons3d["AI in locale"] },
                { label: "Consigli", icon: functionIcons3d["Consigli"] },
                { label: "Cruciverba", icon: functionIcons3d["Cruciverba"] },
                { label: "VoiceSuite", icon: functionIcons3d["VoiceSuite"] },
                { label: "Parlo con me stesso", icon: functionIcons3d["Parlo con me stesso"] },
              ].map((f) => (
                <div key={f.label} className="relative flex flex-col items-center gap-1.5">
                  <div className="relative w-full aspect-square rounded-2xl border border-border/50 bg-card overflow-hidden shadow-lg">
                    <img
                      src={f.icon}
                      alt={f.label}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <Star className="absolute top-1.5 right-1.5 h-4 w-4 fill-primary text-primary" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-medium text-muted-foreground text-center leading-tight">
                    {f.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div id="scarica" className="mt-10 scroll-mt-24">
            <StoreButtons />
            <p className="mt-3 text-xs text-muted-foreground">Disponibile su iPhone, iPad e Android</p>
          </div>
        </section>

        {/* LA TUA AI SEI TU */}
        <section className="px-4 py-10 max-w-5xl mx-auto grid gap-5 sm:grid-cols-2">
          <article className="rounded-3xl border border-border bg-card/60 p-7 text-center">
            <Brain className="mx-auto h-9 w-9 text-primary" />
            <h2 className="mt-4 text-2xl sm:text-3xl font-bold">
              La Tua <span className="text-primary">Intelligenza Artificiale</span> sei Tu.
            </h2>
            <p className="mt-4 text-muted-foreground">Tu impari da Lui e Lui impara da te.</p>
            <p className="mt-2 text-muted-foreground">
              Insieme andremo verso la <span className="font-semibold text-accent">Conoscenza Totale.</span>
            </p>
          </article>

          <article className="rounded-3xl border border-border bg-card/60 p-7 text-center">
            <InfinityIcon className="mx-auto h-9 w-9 text-primary" />
            <h2 className="mt-4 text-2xl sm:text-3xl font-bold">
              Diventa <span className="text-primary">Immortale</span> con il tuo Gemello.
            </h2>
            <p className="mt-4 text-muted-foreground">Tu e il tuo Gemello, una cosa sola.</p>
            <p className="mt-2 font-semibold text-primary">Forever.</p>
          </article>
        </section>

        {/* PILASTRI */}
        <section className="px-4 py-10 max-w-6xl mx-auto">
          <div className="grid gap-4 sm:grid-cols-3">
            {pillars.map(({ icon: Icon, title, desc }) => (
              <article key={title} className="rounded-2xl border border-border bg-card/60 p-6 text-center">
                <Icon className="mx-auto h-8 w-8 text-primary" />
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
              </article>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-card/40 p-5 grid gap-4 sm:grid-cols-3">
            {extras.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3">
                <span className="rounded-xl bg-primary/15 p-2.5">
                  <Icon className="h-5 w-5 text-primary" />
                </span>
                <div>
                  <p className="font-semibold text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA FINALE */}
        <section className="px-4 py-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold">Inizia oggi, gratis.</h2>
          <p className="mt-2 text-muted-foreground">Scarica Gemello 3AI e crea il tuo gemello digitale in pochi minuti.</p>
          <div className="mt-6">
            <StoreButtons size="md" />
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
};

export default Download;
