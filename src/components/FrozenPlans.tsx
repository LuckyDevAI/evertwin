import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown } from "lucide-react";
import SubscriptionManager from "@/components/SubscriptionManager";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";

const ALL_PLANS = [
  { plan: "argento", label: "ARGENTO", storageGb: 5, priceYearly: 10, isLifetime: false, lifetimePrice: null },
  { plan: "oro", label: "ORO", storageGb: 15, priceYearly: 20, isLifetime: false, lifetimePrice: null },
  { plan: "platino", label: "PLATINO", storageGb: 30, priceYearly: 30, isLifetime: false, lifetimePrice: null },
  { plan: "palladio", label: "PALLADIO", storageGb: 70, priceYearly: 50, isLifetime: false, lifetimePrice: null },
  { plan: "uranio", label: "URANIO", storageGb: 120, priceYearly: 70, isLifetime: false, lifetimePrice: null },
  { plan: "plutonio", label: "PLUTONIO", storageGb: 200, priceYearly: 100, isLifetime: false, lifetimePrice: null },
  { plan: "einstenio", label: "EINSTENIO", storageGb: 300, isLifetime: true, priceYearly: 0, lifetimePrice: 991 },
  { plan: "americio", label: "AMERICIO", storageGb: 1000, isLifetime: true, priceYearly: 0, lifetimePrice: 1999, lifetimePriceDisplay: "1.999" },
];

interface FrozenPlansProps {
  userId: string;
}

const FrozenPlans = ({ userId }: FrozenPlansProps) => {
  return (
    <div className="space-y-4">
      {/* All plans */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" />
            Scegli il tuo piano
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {ALL_PLANS.map((plan) => (
            <div
              key={plan.plan}
              className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                plan.isLifetime
                  ? "border-primary/60 bg-primary/10 hover:bg-primary/15"
                  : "border-border bg-secondary/30 hover:bg-secondary/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="uppercase font-bold text-primary border-primary/40">
                  {plan.label}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {plan.storageGb >= 1000 ? `${plan.storageGb / 1000} TB` : `${plan.storageGb} GB`}
                </span>
                {plan.isLifetime && (
                  <Badge className="text-[10px] px-1.5 py-0.5 bg-primary text-primary-foreground">
                    Forever
                  </Badge>
                )}
              </div>
              <span className="text-sm font-semibold">
                {plan.isLifetime
                  ? `€ ${(plan as any).lifetimePriceDisplay ?? plan.lifetimePrice}/lifetime`
                  : `€ ${plan.priceYearly}/anno`}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* IAP Manager */}
      <SubscriptionManager userId={userId} />

      {/* Download badges */}
      <Card>
        <CardContent className="p-5">
          <p className="text-sm text-muted-foreground mb-4 text-center">
            Scarica l'app per gestire il tuo abbonamento
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <a href="https://apps.apple.com" target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-80">
              <img src={appStoreBadge} alt="Scarica su App Store" className="h-12" />
            </a>
            <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-80">
              <img src={googlePlayBadge} alt="Scarica su Google Play" className="h-12" />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FrozenPlans;
