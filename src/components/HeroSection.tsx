import { Button } from "@/components/ui/button";
import { ArrowRight, Play } from "lucide-react";
import DigitalTwinVisual from "./DigitalTwinVisual";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background Grid */}
      <div className="absolute inset-0 grid-pattern opacity-50" />
      
      {/* Gradient Orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-primary/20 blur-[100px] animate-pulse-glow" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-accent/20 blur-[100px] animate-pulse-glow" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-secondary/50 mb-6">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm text-muted-foreground">Tecnologia Digital Twin</span>
            </div>

            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Il Tuo{" "}
              <span className="text-gradient">Gemello Digitale</span>
              <br />
              per Persone Intelligenti
            </h1>

            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto lg:mx-0">
              Crea repliche virtuali dei tuoi asset fisici e processi. 
              Monitora, analizza e ottimizza in tempo reale con la potenza dell'intelligenza artificiale.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button variant="glow" size="xl">
                Richiedi una Demo
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button variant="outline-glow" size="xl">
                <Play className="h-5 w-5" />
                Guarda il Video
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-border/50">
              <div>
                <div className="font-display text-3xl font-bold text-gradient">99.9%</div>
                <div className="text-sm text-muted-foreground">Accuratezza</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-gradient">500+</div>
                <div className="text-sm text-muted-foreground">Clienti</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold text-gradient">24/7</div>
                <div className="text-sm text-muted-foreground">Monitoraggio</div>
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
