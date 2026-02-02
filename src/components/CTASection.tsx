import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

const CTASection = () => {
  const { t } = useLanguage();

  return (
    <section id="contact" className="py-24 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/20 to-background" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/10 blur-[120px]" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-display text-3xl md:text-5xl font-bold mb-6">
            {t('cta.title.1')}{" "}
            <span className="text-gradient">{t('cta.title.2')}</span>?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            {t('cta.description')}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="glow" size="xl">
              {t('cta.trial')}
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button variant="outline-glow" size="xl">
              {t('cta.expert')}
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            {t('cta.terms')}
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
