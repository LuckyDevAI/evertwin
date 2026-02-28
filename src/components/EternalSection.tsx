import { Button } from "@/components/ui/button";
import { Infinity, Globe, Shield, Clock, UsbIcon, Users } from "lucide-react";
import { Suspense, lazy, useState } from "react";
import DashboardModal from "./DashboardModal";

const ImmortalityScene = lazy(() => import("./ImmortalityScene"));

const EternalSection = () => {
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);

  return (
    <section id="eternal" className="py-32 relative overflow-hidden min-h-screen flex items-center">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/10 to-transparent" />
      
      {/* 3D Scene */}
      <div className="absolute inset-0 opacity-80">
        <Suspense fallback={
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        }>
          <ImmortalityScene />
        </Suspense>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-primary glow-primary mb-8">
            <Infinity className="h-10 w-10 text-primary-foreground" />
          </div>

          {/* Main Message */}
          <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Il Tuo Gemello Digitale
            <br />
            <span className="text-gradient">Vivrà per Sempre</span>
          </h2>
          
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed backdrop-blur-sm bg-background/30 p-4 rounded-xl">
            Crea una versione digitale di te stesso che rimarrà accessibile per le generazioni future. 
            La tua conoscenza, la tua essenza, i tuoi ricordi, preservati per l'eternità.
          </p>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="p-6 rounded-2xl bg-card/80 border border-border backdrop-blur-md">
              <Globe className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Accessibile Ovunque</h3>
              <p className="text-sm text-muted-foreground">
                Il tuo gemello digitale sarà sempre raggiungibile da qualsiasi parte del mondo.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-card/80 border border-border backdrop-blur-md">
              <Shield className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Protetto e Sicuro</h3>
              <p className="text-sm text-muted-foreground">
                Crittografia AES-256 per garantire l'integrità e la privacy dei tuoi dati.
              </p>
            </div>
            
            <div className="p-6 rounded-2xl bg-card/80 border border-border backdrop-blur-md">
              <Clock className="h-8 w-8 text-primary mx-auto mb-4" />
              <h3 className="font-display font-semibold mb-2">Per Sempre</h3>
              <p className="text-sm text-muted-foreground">
                Archiviazione permanente e export su USB-C per i tuoi eredi.
              </p>
            </div>
          </div>

          {/* New USB Export Feature Highlight */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border border-primary/20 mb-8">
            <div className="flex flex-col md:flex-row items-center justify-center gap-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/20">
                  <UsbIcon className="h-8 w-8 text-primary" />
                </div>
                <div className="text-left">
                  <h4 className="font-display font-semibold">Export Criptato USB-C</h4>
                  <p className="text-sm text-muted-foreground">
                    Salva tutti i tuoi dati criptati su chiavetta USB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/20">
                  <Users className="h-8 w-8 text-accent" />
                </div>
                <div className="text-left">
                  <h4 className="font-display font-semibold">Gestione Eredi</h4>
                  <p className="text-sm text-muted-foreground">
                    Autorizza chi potrà accedere ai tuoi dati
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <Button 
            variant="glow" 
            size="xl" 
            className="group"
            onClick={() => setIsDashboardOpen(true)}
          >
            <span>Pubblica Visibile per Sempre</span>
            <Infinity className="h-5 w-5 group-hover:rotate-180 transition-transform duration-500" />
          </Button>
          
          <p className="text-sm text-muted-foreground mt-4">
            Inizia oggi a costruire la tua eredità digitale
          </p>
        </div>
      </div>

      {/* Dashboard Modal */}
      <DashboardModal 
        isOpen={isDashboardOpen} 
        onClose={() => setIsDashboardOpen(false)} 
      />
    </section>
  );
};

export default EternalSection;
