import { Button } from "@/components/ui/button";
import { Infinity, Globe, Shield, Clock } from "lucide-react";

const EternalSection = () => {
  return (
    <section id="eternal" className="py-32 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/10 to-background" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/5 blur-[150px]" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full bg-accent/10 blur-[100px]" />
      
      {/* Animated rings */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px]">
        <div className="absolute inset-0 rounded-full border border-primary/10 animate-ping" style={{ animationDuration: '4s' }} />
        <div className="absolute inset-12 rounded-full border border-primary/20 animate-ping" style={{ animationDuration: '3s', animationDelay: '0.5s' }} />
        <div className="absolute inset-24 rounded-full border border-primary/30 animate-ping" style={{ animationDuration: '2s', animationDelay: '1s' }} />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-primary glow-primary mb-8">
            <Infinity className="h-10 w-10 text-primary-foreground" />
          </div>

          {/* Main Message */}
          <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Il Tuo Gemello Digitale{" "}
            <span className="text-gradient">Vivrà per Sempre</span>
          </h2>
          
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
            Crea una versione digitale di te stesso che rimarrà accessibile per le generazioni future. 
            La tua conoscenza, la tua essenza, i tuoi ricordi — preservati per l'eternità.
          </p>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="p-6 rounded-2xl bg-card/50 border border-border backdrop-blur-sm">
              <Globe className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Accessibile Ovunque</h3>
              <p className="text-sm text-muted-foreground">
                Il tuo gemello digitale sarà sempre raggiungibile da qualsiasi parte del mondo.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-card/50 border border-border backdrop-blur-sm">
              <Shield className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Protetto e Sicuro</h3>
              <p className="text-sm text-muted-foreground">
                Tecnologia blockchain per garantire l'integrità e l'autenticità dei tuoi dati.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-card/50 border border-border backdrop-blur-sm">
              <Clock className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Per Sempre</h3>
              <p className="text-sm text-muted-foreground">
                Archiviazione permanente su infrastruttura decentralizzata e resiliente.
              </p>
            </div>
          </div>

          {/* CTA */}
          <Button variant="glow" size="xl" className="group">
            <span>Pubblica Visibile per Sempre</span>
            <Infinity className="h-5 w-5 group-hover:rotate-180 transition-transform duration-500" />
          </Button>
          
          <p className="text-sm text-muted-foreground mt-4">
            Inizia oggi a costruire la tua eredità digitale
          </p>
        </div>
      </div>
    </section>
  );
};

export default EternalSection;
