import { useLanguage } from "@/hooks/useLanguage";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import immortalBadge from "@/assets/immortal-badge.png";

const plans = [
  { nameKey: "pricing.plan.free", storage: "1 GB", price: null, highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.silver", storage: "5 GB", price: "10", highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.gold", storage: "15 GB", price: "20", highlight: true, isLifetime: false },
  { nameKey: "pricing.plan.platinum", storage: "30 GB", price: "30", highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.palladium", storage: "70 GB", price: "50", highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.uranium", storage: "120 GB", price: "70", highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.plutonium", storage: "200 GB", price: "100", highlight: false, isLifetime: false },
  { nameKey: "pricing.plan.einsteinium", storage: "300 GB", price: "991", highlight: false, isLifetime: true },
  { nameKey: "pricing.plan.americium", storage: "1 TB", price: "1.999", highlight: false, isLifetime: true },
];

const PricingSection = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <section id="pricing" className="py-20 px-4 bg-secondary/30">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            {t('pricing.title')}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t('pricing.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.nameKey}
              className={`relative rounded-2xl p-5 flex flex-col items-center text-center transition-all duration-300 hover:scale-105 ${
                plan.highlight
                  ? "bg-gradient-to-br from-vivid-red via-vivid-green to-vivid-blue text-primary-foreground shadow-xl shadow-vivid-red/25 ring-2 ring-vivid-green scale-[1.02]"
                  : "bg-card border border-border shadow-lg hover:border-vivid-blue/40"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-vivid-blue text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Zap className="h-3 w-3" /> {t('pricing.popular')}
                </div>
              )}
              {plan.isLifetime && (
                <>
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                    {t('pricing.forever') || 'Per Sempre'}
                  </div>
                  <img
                    src={immortalBadge}
                    alt="Immortal Badge"
                    className="absolute -top-6 -right-6 w-16 h-16 object-contain pointer-events-none"
                  />
                </>
              )}

              <h3 className={`text-sm font-bold tracking-wider mt-2 mb-3 ${plan.highlight ? '' : 'text-foreground'}`}>
                {t(plan.nameKey)}
              </h3>

              <div className="mb-1">
                {plan.price ? (
                  <div className="flex items-baseline justify-center gap-1">
                    <span className={`text-3xl font-extrabold ${!plan.highlight ? 'text-vivid-green' : ''}`}>{plan.price}</span>
                    <span className={`text-sm ${plan.highlight ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                      {plan.isLifetime ? t('pricing.lifetime') || '/lifetime' : t('pricing.perYear')}
                    </span>
                  </div>
                ) : (
                  <div className="text-lg font-bold">{t('pricing.freeDays')}</div>
                )}
              </div>

              <div className={`flex items-center gap-1.5 mt-3 mb-4 text-sm ${plan.highlight ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                <Check className={`h-4 w-4 ${!plan.highlight ? 'text-vivid-red' : ''}`} />
                <span>{plan.storage} {t('pricing.storage')}</span>
              </div>

              <Button
                size="sm"
                variant={plan.highlight ? "secondary" : "outline"}
                className="w-full mt-auto text-xs"
                onClick={() => navigate("/plans")}
              >
                {plan.price ? t('pricing.choose') : t('pricing.startFree')}
              </Button>
            </div>
          ))}

          {/* Casella RINNOVO come 8° elemento nella griglia */}
          <div className="relative rounded-2xl p-5 flex flex-col items-center justify-start text-center transition-all duration-300 hover:scale-105 bg-card border border-border shadow-lg">
            <h3 className="text-sm font-bold tracking-wider mt-2 mb-3 text-foreground">{t('pricing.renewal')}</h3>
            <p className="text-muted-foreground text-xs leading-relaxed -mt-[10px]">
              {t('pricing.renewalDesc')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
