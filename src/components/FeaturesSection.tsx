import { Dumbbell, HardHat, ChevronDown } from "lucide-react";
import { useState } from "react";

interface ApplicationAreaProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  features: { title: string; description: string }[];
  accentColor: "primary" | "accent";
}

const ApplicationArea = ({ icon, title, description, features, accentColor }: ApplicationAreaProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const colorClasses = {
    primary: {
      bg: "bg-primary/10",
      text: "text-primary",
      border: "border-primary/50",
      glow: "group-hover:shadow-primary/20",
    },
    accent: {
      bg: "bg-accent/10",
      text: "text-accent",
      border: "border-accent/50",
      glow: "group-hover:shadow-accent/20",
    },
  };

  const colors = colorClasses[accentColor];

  return (
    <div className={`group relative rounded-2xl bg-card border border-border hover:${colors.border} transition-all duration-300 hover:shadow-xl ${colors.glow} overflow-hidden`}>
      <div 
        className="p-6 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className={`p-3 rounded-xl ${colors.bg} ${colors.text}`}>
              {icon}
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold mb-2">{title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
            </div>
          </div>
          <button className={`p-2 rounded-lg ${colors.bg} ${colors.text} transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className={`grid transition-all duration-500 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <div className="px-6 pb-6 pt-2 border-t border-border/50">
            <div className="grid gap-4">
              {features.map((feature, index) => (
                <div key={index} className="flex gap-3">
                  <div className={`h-2 w-2 rounded-full ${colors.bg} ${colors.text} mt-2 flex-shrink-0`}>
                    <div className={`h-2 w-2 rounded-full ${colors.text.replace('text-', 'bg-')}`} />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm mb-1">{feature.title}</h4>
                    <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const applicationAreas = [
  {
    icon: <Dumbbell className="h-6 w-6" />,
    title: "Sport e Prestazioni Atletiche",
    description: "Nello sport professionistico, il gemello digitale ottimizza l'allenamento e la longevità dell'atleta.",
    accentColor: "primary" as const,
    features: [
      {
        title: "Prevenzione Infortuni",
        description: "Analisi degli stress biomeccanici su muscoli e articolazioni per individuare pattern di rischio prima che si verifichi una lesione.",
      },
      {
        title: "Ottimizzazione delle Performance",
        description: "Simulazione della risposta del corpo a diverse condizioni ambientali (altitudine, umidità) o strategie di alimentazione durante una gara.",
      },
      {
        title: "Riabilitazione",
        description: "Modellazione del processo di recupero per adattare i carichi di lavoro durante la fisioterapia.",
      },
    ],
  },
  {
    icon: <HardHat className="h-6 w-6" />,
    title: "Sicurezza sul Lavoro e Ergonomia",
    description: "Utilizzo di avatar digitali per testare la sicurezza e migliorare la formazione in ambienti critici.",
    accentColor: "accent" as const,
    features: [
      {
        title: "Simulazione in Fabbrica",
        description: "Utilizzo di avatar digitali per testare la sicurezza di una postazione di lavoro, riducendo il rischio di disturbi muscolo-scheletrici.",
      },
      {
        title: "Formazione",
        description: "Addestramento di chirurghi o operatori in ambienti ad alto rischio tramite simulazioni iper-realistiche basate su gemelli digitali.",
      },
    ],
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 relative">
      <div className="absolute inset-0 grid-pattern opacity-30" />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <span className="text-primary text-sm font-medium tracking-wider uppercase">Ambiti di Applicazione</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-4 mb-4">
            Dove il Gemello Digitale<br />fa la Differenza
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Dalla medicina personalizzata allo sport professionistico, scopri come la tecnologia 
            del gemello digitale sta rivoluzionando diversi settori.
          </p>
        </div>

        {/* Lancio Conoscenza */}
        <div className="max-w-2xl mx-auto text-center relative">
          <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-primary/10 to-accent/10 rounded-3xl blur-2xl" />
          <div className="relative rounded-3xl border border-accent/30 bg-card/80 backdrop-blur-sm p-6 md:p-8 space-y-4">
            <h2 className="font-display text-2xl md:text-4xl font-bold leading-tight">
              La Tua <span className="text-primary">Intelligenza</span><br />
              <span className="text-primary">Artificiale</span> sei Tu.
            </h2>
            <p className="text-base md:text-lg text-muted-foreground font-medium">
              Tu impari da Lei<br />
              e<br />
              Lei impara da te.
            </p>
            <p className="text-xl md:text-2xl text-golden-yellow max-w-lg mx-auto leading-relaxed">
              Insieme andrete verso la<br />
              <span className="font-semibold">Conoscenza Totale.</span>
            </p>
            <div className="pt-2 text-2xl">🧠</div>
          </div>
        </div>

        {/* Lancio Immortalità */}
        <div className="mt-12 max-w-3xl mx-auto text-center relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-3xl blur-2xl" />
          <div className="relative rounded-3xl border border-primary/30 bg-card/80 backdrop-blur-sm p-10 md:p-14 space-y-6">
            <h2 className="font-display text-3xl md:text-5xl font-bold leading-tight">
              Diventa <span className="text-primary">Immortale</span><br />
              con il tuo Gemello.<br />
              Vivrete per sempre.
            </h2>
            <p className="text-2xl md:text-3xl text-golden-yellow max-w-lg mx-auto leading-relaxed font-semibold">
              Tu e il tuo Gemello,<br />
              una cosa sola.<br />
              <span className="text-primary font-semibold">Forever.</span>
            </p>
            <div className="pt-2 text-4xl">♾️</div>
          </div>
        </div>

        {/* Application Areas - dopo Immortalità */}
        <div className="grid gap-6 max-w-4xl mx-auto mt-16">
          {applicationAreas.map((area, index) => (
            <ApplicationArea
              key={index}
              icon={area.icon}
              title={area.title}
              description={area.description}
              features={area.features}
              accentColor={area.accentColor}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
