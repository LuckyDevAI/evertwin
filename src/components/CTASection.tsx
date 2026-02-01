import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const CTASection = () => {
  return (
    <section id="contact" className="py-24 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/20 to-background" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/10 blur-[120px]" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-display text-3xl md:text-5xl font-bold mb-6">
            Pronto a Trasformare il Tuo{" "}
            <span className="text-gradient">Business</span>?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Unisciti a centinaia di aziende che stanno già utilizzando i gemelli digitali 
            per ottimizzare le operazioni e ridurre i costi.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="glow" size="xl">
              Inizia la Prova Gratuita
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button variant="outline-glow" size="xl">
              Parla con un Esperto
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            14 giorni di prova gratuita • Nessuna carta di credito richiesta
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
