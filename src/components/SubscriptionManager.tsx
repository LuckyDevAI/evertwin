import { useInAppPurchases, IAPProduct } from "@/hooks/useInAppPurchases";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, Crown, RefreshCw, Smartphone, Zap } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/hooks/useLanguage";

interface SubscriptionManagerProps {
  userId: string;
}

const SubscriptionManager = ({ userId }: SubscriptionManagerProps) => {
  const { t } = useLanguage();
  const {
    ready,
    products,
    loading,
    purchasing,
    error,
    currentPlan,
    platform,
    purchase,
    restorePurchases,
  } = useInAppPurchases(userId);

  const handlePurchase = async (productId: string) => {
    try {
      await purchase(productId);
    } catch {
      toast.error(t('sub.purchaseError'));
    }
  };

  const handleRestore = async () => {
    toast.info(t('sub.restoring'));
    const restored = await restorePurchases();
    if (restored) {
      toast.success(t('sub.restored'));
      return;
    }

    toast.error("Ripristino non riuscito");
  };

  if (platform === "web") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Smartphone className="h-5 w-5" /> {t('sub.mobileTitle')}
          </CardTitle>
          <CardDescription>
            {t('sub.mobileDesc')}
          </CardDescription>
          <p className="text-xs text-muted-foreground mt-2 font-medium">
            Gli upgrade intra-annuali saranno rimborsati pro-quota settimanale (1/54 × le settimane non usufruite)
          </p>
        </CardHeader>
        <CardContent>
          {currentPlan && (
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-primary" />
              <span className="text-sm">
                {t('sub.currentPlan')}: <strong className="text-primary uppercase">{currentPlan}</strong>
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" /> {t('sub.title')}
          </CardTitle>
          <CardDescription>
            {currentPlan
              ? `${t('sub.hasPlan')} ${currentPlan.toUpperCase()}`
              : t('sub.choosePlan')}
          </CardDescription>
        </CardHeader>
      </Card>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            isCurrentPlan={currentPlan === product.plan}
            purchasing={purchasing === product.id}
            onPurchase={() => handlePurchase(product.id)}
            t={t}
          />
        ))}
      </div>

      <div className="flex justify-center pt-2">
        <Button variant="ghost" size="sm" onClick={handleRestore} className="text-xs">
          <RefreshCw className="h-3 w-3 mr-1" />
          {t('sub.restore')}
        </Button>
      </div>
    </div>
  );
};

const ProductCard = ({
  product,
  isCurrentPlan,
  purchasing,
  onPurchase,
  t,
}: {
  product: IAPProduct;
  isCurrentPlan: boolean;
  purchasing: boolean;
  onPurchase: () => void;
  t: (key: string) => string;
}) => {
  const isPopular = product.plan === "oro";

  return (
    <Card
      className={`relative transition-all duration-200 ${
        isCurrentPlan
          ? "ring-2 ring-primary shadow-lg"
          : isPopular
          ? "ring-1 ring-primary/50"
          : ""
      }`}
    >
      {isPopular && !isCurrentPlan && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-primary text-primary-foreground text-[10px] px-2 py-0.5 flex items-center gap-1">
            <Zap className="h-2.5 w-2.5" /> {t('sub.popular')}
          </Badge>
        </div>
      )}

      {isCurrentPlan && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-primary text-primary-foreground text-[10px] px-2 py-0.5 flex items-center gap-1">
            <Check className="h-2.5 w-2.5" /> {t('sub.active')}
          </Badge>
        </div>
      )}

      <CardContent className="pt-5 pb-4 text-center space-y-2">
        <h3 className="text-sm font-bold tracking-wider">{product.label}</h3>

        <div className="flex items-baseline justify-center gap-1">
          <span className="text-2xl font-extrabold text-primary">
            {product.storePrice || `€${product.priceYearly}`}
          </span>
          <span className="text-xs text-muted-foreground">{t('sub.perYear')}</span>
        </div>

        <p className="text-xs text-muted-foreground">
          {product.storageGb} GB {t('sub.storage')}
        </p>

        <Button
          size="sm"
          variant={isCurrentPlan ? "secondary" : "default"}
          className="w-full mt-2"
          disabled={isCurrentPlan || purchasing}
          onClick={onPurchase}
        >
          {purchasing ? (
            <Loader2 className="h-3 w-3 animate-spin mr-1" />
          ) : isCurrentPlan ? (
            <>
              <Check className="h-3 w-3 mr-1" /> {t('sub.active')}
            </>
          ) : (
            t('sub.subscribe')
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default SubscriptionManager;
