import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Loader2, Check, RotateCcw } from "lucide-react";
import { useInAppPurchases } from "@/hooks/useInAppPurchases";
import { useIsNativeApp, useIsNativeIOS, useIsNativeAndroid } from "@/hooks/useIsNativeApp";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import { toast } from "sonner";
import { APP_STORE_EXTERNAL_URL, GOOGLE_PLAY_EXTERNAL_URL, openAppStore, openGooglePlay } from "@/lib/storeLinks";
import PurchaseUnavailableDialog, { PurchaseErrorInfo } from "@/components/PurchaseUnavailableDialog";
import SubscriptionTrialTerms from "@/components/SubscriptionTrialTerms";

const ALL_PLANS = [
  { plan: "oro", label: "ORO", storageGb: 15, priceYearly: 20, isLifetime: false, lifetimePrice: null, iapId: "eterny_oro" },
  { plan: "platino", label: "PLATINO", storageGb: 30, priceYearly: 30, isLifetime: false, lifetimePrice: null, iapId: "eterny_platino" },
  { plan: "palladio", label: "PALLADIO", storageGb: 70, priceYearly: 50, isLifetime: false, lifetimePrice: null, iapId: "eterny_palladio" },
  { plan: "uranio", label: "URANIO", storageGb: 120, priceYearly: 70, isLifetime: false, lifetimePrice: null, iapId: "eterny_uranio" },
  { plan: "plutonio", label: "PLUTONIO", storageGb: 200, priceYearly: 100, isLifetime: false, lifetimePrice: null, iapId: "eterny_plutonio" },
  { plan: "einstenio", label: "EINSTENIO", storageGb: 300, isLifetime: true, priceYearly: 0, lifetimePrice: 991, iapId: "eterny_einstenio_lifetime" },
];

interface FrozenPlansProps {
  userId: string;
}

const FrozenPlans = ({ userId }: FrozenPlansProps) => {
  const isNative = useIsNativeApp();
  const isNativeIOS = useIsNativeIOS();
  const isNativeAndroid = useIsNativeAndroid();
  const { products, purchasing, purchase, currentPlan, ready, restorePurchases, restoring } = useInAppPurchases(userId);

  const [errorDialog, setErrorDialog] = useState<PurchaseErrorInfo | null>(null);

  const handlePurchase = async (iapId: string) => {
    const tid = toast.loading("Apertura dello Store...", { duration: 8000 });
    try {
      const result = await purchase(iapId);
      toast.dismiss(tid);
      if (result.ok === false) {
        if (result.reason === "cancelled") {
          toast.info("Acquisto annullato");
        } else {
          // Apple 2.1(b): dialog elegante con dettagli errore + Ripristina acquisti
          setErrorDialog({
            reason: result.reason,
            errorCode: result.errorCode,
            errorMessage: result.errorMessage,
            productId: iapId,
          });
        }
      } else if (result.ok === true) {
        toast.success("Acquisto completato!");
      }
    } catch (err: any) {
      toast.dismiss(tid);
      setErrorDialog({
        reason: "exception",
        errorMessage: err?.message,
        productId: iapId,
      });
    }
  };

  const handleRestore = async () => {
    const toastId = toast.loading("Ripristino acquisti in corso...");
    try {
      const res = await restorePurchases();
      toast.dismiss(toastId);
      if (res.ok) {
        toast.success("Acquisti ripristinati con successo");
        setErrorDialog(null);
      } else if (res.reason === "nothing") {
        toast.info("Nessun acquisto da ripristinare trovato");
      } else {
        toast.error(res.errorMessage || "Ripristino non riuscito");
      }
    } catch {
      toast.dismiss(toastId);
      toast.error("Errore nel ripristino degli acquisti");
    } finally {
      toast.dismiss(toastId);
    }
  };

  const handleRetry = async () => {
    const productId = errorDialog?.productId;
    setErrorDialog(null);
    if (productId) await handlePurchase(productId);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" />
            Scegli il tuo piano
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <SubscriptionTrialTerms />
          {ALL_PLANS
            // Apple 3.1.1: su iOS native nascondi qualsiasi piano senza IAP equivalente
            .filter((plan) => (isNativeIOS ? !!plan.iapId : true))
            .map((plan) => {
            const iapProduct = products.find(p => p.id === plan.iapId);
            const canBuy = isNative && plan.iapId && (iapProduct?.canPurchase || ready);
            const isPurchasing = purchasing === plan.iapId;
            const isOwned = currentPlan === plan.plan;

            return (
              <button
                key={plan.plan}
                type="button"
                disabled={isPurchasing || isOwned}
                onClick={() => {
                  if (!isNative) {
                    toast.info("Gli acquisti sono disponibili solo tramite l'app");
                    return;
                  }
                  if (!plan.iapId) {
                    toast.info("Questo piano non è disponibile per l'acquisto in-app");
                    return;
                  }
                  if (!canBuy) {
                    handlePurchase(plan.iapId);
                    return;
                  }
                  handlePurchase(plan.iapId);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-lg border transition-colors text-left ${
                  isOwned
                    ? "border-primary bg-primary/20 ring-2 ring-primary"
                    : plan.isLifetime
                    ? "border-primary/60 bg-primary/10 hover:bg-primary/15"
                    : "border-border bg-secondary/30 hover:bg-secondary/60"
                } ${!isOwned ? "cursor-pointer active:scale-[0.98]" : ""}`}
              >
                <div className="flex flex-col items-start gap-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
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
                  <div className="text-[11px] text-muted-foreground leading-tight text-left">
                    {plan.isLifetime
                      ? "LifeTime · Accesso a vita · Nessun rinnovo"
                      : `Abbonamento 1 anno · Rinnovo automatico · ~€${(plan.priceYearly / 12).toFixed(2)}/mese`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold whitespace-nowrap">
                    {plan.isLifetime
                      ? `€ ${(plan as any).lifetimePriceDisplay ?? plan.lifetimePrice} LifeTime`
                      : iapProduct?.storePrice || `€ ${plan.priceYearly}/anno`}
                  </span>
                  {isPurchasing && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                  {isOwned && <Check className="h-4 w-4 text-primary" />}
                </div>
              </button>

            );
          })}
        </CardContent>
      </Card>

      {/* Apple Guideline 3.1.2(c): disclosure obbligatoria per auto-renewable subscriptions */}
      <Card>
        <CardContent className="p-4 space-y-2 text-[11px] text-muted-foreground leading-relaxed">
          <p className="font-semibold text-foreground text-xs">Informazioni sull'abbonamento</p>
          <p>
            Se lo store conferma una prova gratuita, il primo pagamento avviene al termine della prova salvo disdetta; altrimenti alla conferma dell’acquisto.
            L'abbonamento si rinnova automaticamente alla stessa quota annuale a meno che il
            rinnovo automatico non venga disattivato almeno 24 ore prima della fine del periodo
            in corso. L'addebito per il rinnovo viene effettuato entro 24 ore dalla fine del
            periodo corrente. Puoi gestire o annullare l'abbonamento in qualsiasi momento in
            <strong> Impostazioni → [tuo nome] → Abbonamenti</strong> sul tuo dispositivo Apple.
          </p>
          <SubscriptionTrialTerms lifetime />
          <p className="pt-1">
            Consulta i nostri{" "}
            <a href="/privacy-eula#eula" className="text-primary underline font-medium">
              Termini di Uso (EULA)
            </a>{" "}
            e la{" "}
            <a href="/privacy-eula#privacy" className="text-primary underline font-medium">
              Privacy Policy
            </a>.
          </p>
        </CardContent>
      </Card>


      {/* Ripristina acquisti — richiesto da Apple App Store per acquisti non consumabili */}
      {isNative && (
        <Button
          variant="outline"
          onClick={handleRestore}
          disabled={restoring}
          className="w-full"
        >
          {restoring ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RotateCcw className="h-4 w-4 mr-2" />
          )}
          Ripristina acquisti
        </Button>
      )}

      {/* Download badges - only on web */}
      {!isNative && (
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-4 text-center">
              Scarica l'app per gestire il tuo abbonamento
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              {!isNativeAndroid && (
                <a href={APP_STORE_EXTERNAL_URL} onClick={openAppStore} target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-80">
                  <img src={appStoreBadge} alt="Scarica su App Store" className="h-12" />
                </a>
              )}
              {!isNativeIOS && (
                <a href={GOOGLE_PLAY_EXTERNAL_URL} onClick={openGooglePlay} target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-80">
                  <img src={googlePlayBadge} alt="Scarica su Google Play" className="h-12" />
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <PurchaseUnavailableDialog
        open={!!errorDialog}
        onOpenChange={(o) => !o && setErrorDialog(null)}
        error={errorDialog}
        onRestore={handleRestore}
        onRetry={handleRetry}
        restoring={restoring}
      />
    </div>
  );
};

export default FrozenPlans;
