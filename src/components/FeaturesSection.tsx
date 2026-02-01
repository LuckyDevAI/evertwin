import { Activity, BarChart3, Boxes, Cloud, Lock, Zap } from "lucide-react";
import FeatureCard from "./FeatureCard";

const features = [
  {
    icon: Boxes,
    title: "Modellazione 3D",
    description: "Crea rappresentazioni digitali precise dei tuoi asset fisici con tecnologia di modellazione avanzata.",
    accentColor: "primary" as const,
  },
  {
    icon: Activity,
    title: "Monitoraggio Real-time",
    description: "Traccia lo stato e le performance dei tuoi sistemi in tempo reale con sensori IoT integrati.",
    accentColor: "accent" as const,
  },
  {
    icon: BarChart3,
    title: "Analytics Avanzate",
    description: "Analizza dati storici e predici comportamenti futuri con algoritmi di machine learning.",
    accentColor: "primary" as const,
  },
  {
    icon: Zap,
    title: "Automazione Intelligente",
    description: "Automatizza processi e rispondi agli eventi in tempo reale con workflow personalizzabili.",
    accentColor: "accent" as const,
  },
  {
    icon: Cloud,
    title: "Cloud Scalabile",
    description: "Infrastruttura cloud sicura e scalabile per gestire migliaia di gemelli digitali contemporaneamente.",
    accentColor: "primary" as const,
  },
  {
    icon: Lock,
    title: "Sicurezza Enterprise",
    description: "Protezione dei dati di livello enterprise con crittografia end-to-end e compliance GDPR.",
    accentColor: "accent" as const,
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 relative">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <span className="text-primary text-sm font-medium tracking-wider uppercase">Funzionalità</span>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-4 mb-4">
            Tutto Ciò di Cui Hai Bisogno
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Una piattaforma completa per creare, gestire e ottimizzare i tuoi gemelli digitali 
            con strumenti all'avanguardia.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard
              key={index}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              accentColor={feature.accentColor}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
