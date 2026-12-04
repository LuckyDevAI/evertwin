import { useLanguage } from "@/hooks/useLanguage";
import { useIsNativeIOS, useIsNativeAndroid, useIsNativeApp } from "@/hooks/useIsNativeApp";
import immortalBadge from "@/assets/immortal-gemini-badge.webp";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import { Check, Zap, Gift, Send, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { APP_STORE_EXTERNAL_URL, GOOGLE_PLAY_EXTERNAL_URL, openAppStore, openGooglePlay } from "@/lib/storeLinks";
import { useInAppPurchases } from "@/hooks/useInAppPurchases";
import SubscriptionTrialTerms from "@/components/SubscriptionTrialTerms";


const plans = [
  { nameKey: "pricing.plan.free", storage: "1 GB", price: null, highlight: false, isLifetime: false, iapId: null },
  { nameKey: "pricing.plan.gold", storage: "15 GB", price: "20", highlight: true, isLifetime: false, iapId: "eterny_oro" },
  { nameKey: "pricing.plan.platinum", storage: "30 GB", price: "30", highlight: false, isLifetime: false, iapId: "eterny_platino" },
  { nameKey: "pricing.plan.palladium", storage: "70 GB", price: "50", highlight: false, isLifetime: false, iapId: "eterny_palladio" },
  { nameKey: "pricing.plan.uranium", storage: "120 GB", price: "70", highlight: false, isLifetime: false, iapId: "eterny_uranio" },
  { nameKey: "pricing.plan.plutonium", storage: "200 GB", price: "100", highlight: false, isLifetime: false, iapId: "eterny_plutonio" },
  { nameKey: "pricing.plan.einsteinium", storage: "300 GB", price: "991", highlight: false, isLifetime: true, iapId: "eterny_einstenio_lifetime" },
];

const giftPlans = [
  { label: "ORO", value: "oro" },
  { label: "PLATINO", value: "platino" },
  { label: "PALLADIO", value: "palladio" },
  { label: "URANIO", value: "uranio" },
  { label: "PLUTONIO", value: "plutonio" },
  { label: "EINSTENIO", value: "einstenio" },
];

const PricingSection = () => {
  const { t } = useLanguage();
  const isNative = useIsNativeApp();
  const isNativeIOS = useIsNativeIOS();
  const isNativeAndroid = useIsNativeAndroid();
  const navigate = useNavigate();
  const [giftEmail, setGiftEmail] = useState("");
  const [giftPlan, setGiftPlan] = useState("oro");
  const [sending, setSending] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  // Apple 5.1.1(v): consenti l'acquisto IAP senza registrazione su iOS native
  const { purchase, purchasing, restorePurchases, loading: iapLoading } = useInAppPurchases(undefined);

  const handleGuestPurchase = async (iapId: string) => {
    const tid = toast.loading("Apertura dello Store...", { duration: 8000 });
    try {
      const result = await purchase(iapId);
      toast.dismiss(tid);
      if (result.ok === true) {
        toast.success("Acquisto completato! Registrati per sincronizzare l'acquisto su altri dispositivi.", { duration: 6000 });
        // proponi registrazione opzionale post-acquisto
        setTimeout(() => navigate("/login"), 1500);
      } else if (result.ok === false && result.reason !== "cancelled") {
        toast.error("Acquisto non riuscito. Riprova o usa 'Ripristina acquisti'.");
      }
    } catch (err: any) {
      toast.dismiss(tid);
      toast.error(err?.message || "Errore acquisto");
    }
  };

  const handleGuestRestore = async () => {
    const tid = toast.loading("Ripristino acquisti...");
    try {
      const res = await restorePurchases();
      toast.dismiss(tid);
      if (res.ok) {
        toast.success("Acquisti ripristinati. Accedi per associarli al tuo account.");
        navigate("/login");
      } else if (res.reason === "nothing") {
        toast.info("Nessun acquisto da ripristinare");
      } else {
        toast.error(res.errorMessage || "Ripristino non riuscito");
      }
    } catch {
      toast.dismiss(tid);
      toast.error("Errore nel ripristino");
    }
  };


  const handleSendGift = async () => {
    if (!giftEmail || !giftEmail.includes("@")) {
      toast.error("Inserisci un'email valida");
      return;
    }

    setSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Devi effettuare il login per regalare un abbonamento");
        setSending(false);
        return;
      }

      // Get sender name from profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, first_name")
        .eq("user_id", session.user.id)
        .maybeSingle();

      const senderName = profile?.display_name || profile?.first_name || session.user.email?.split("@")[0] || "Un amico";
      const selectedPlan = giftPlans.find(p => p.value === giftPlan);

      const { data, error } = await supabase.functions.invoke("send-gift-email", {
        body: {
          recipientEmail: giftEmail.trim(),
          planLabel: selectedPlan?.label || "ORO",
          senderName,
        },
      });

      if (error) throw error;

      toast.success(`Regalo pronto! Controlla la tua email e inoltrala a ${giftEmail} 🎁`);
      setGiftEmail("");
      setGiftOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Errore nell'invio del regalo");
    } finally {
      setSending(false);
    }
  };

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

        <div className="mb-8 max-w-2xl mx-auto text-center"><SubscriptionTrialTerms /></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {plans
            // Apple 3.1.1: su iOS native nascondi i piani senza IAP equivalente
            .filter((plan) => (isNativeIOS ? !!plan.iapId : true))
            .map((plan) => (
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
              <h3 className={`text-sm font-bold tracking-wider mt-2 mb-3 ${plan.highlight ? '' : 'text-foreground'}`}>
                {t(plan.nameKey)}
              </h3>

              {plan.isLifetime && (
                <img src={immortalBadge} alt={t("pricing.badge")} className="absolute top-3 right-3 h-14 w-14 object-contain drop-shadow-lg" />
              )}

              <div className="mb-1">
                {plan.price ? (
                  <div className="flex items-baseline justify-center gap-1">
                    <span className={`text-3xl font-extrabold ${!plan.highlight ? 'text-vivid-green' : ''}`}>{plan.price}</span>
                    <span className={`text-sm ${plan.highlight ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                      {plan.isLifetime ? t('pricing.lifetime') || '€ LifeTime' : t('pricing.perYear')}
                    </span>
                  </div>
                ) : (
                  <div className="text-lg font-bold">{t('pricing.freeDays')}</div>
                )}
              </div>

              {plan.isLifetime && <div className="mb-3"><SubscriptionTrialTerms lifetime /></div>}
              <div className={`flex items-center gap-1.5 mt-3 mb-4 text-sm ${plan.highlight ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                <Check className={`h-4 w-4 ${!plan.highlight ? 'text-vivid-red' : ''}`} />
                <span>{plan.storage} {t('pricing.storage')}</span>
              </div>

              <Button
                size="sm"
                variant={plan.highlight ? "secondary" : "outline"}
                className="w-full mt-auto text-xs"
                disabled={Boolean(plan.iapId) && purchasing === plan.iapId}
                onClick={() => {
                  // Apple 5.1.1(v): su iOS native consenti acquisto IAP senza login obbligatorio
                  if (isNativeIOS && plan.iapId) {
                    handleGuestPurchase(plan.iapId);
                    return;
                  }
                  navigate("/login");
                }}
              >
                {plan.iapId && purchasing === plan.iapId ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  plan.price ? t('pricing.choose') : t('pricing.startFree')
                )}
              </Button>
            </div>
          ))}


          {/* Casella REGALA — nascosta su iOS native (Apple 3.1.1: solo IAP) */}
          {!isNativeIOS && (
          <div className="relative rounded-2xl p-5 flex flex-col items-center justify-start text-center transition-all duration-300 bg-card border border-border shadow-lg">
            {!giftOpen ? (
              <button
                onClick={() => setGiftOpen(true)}
                className="w-full h-full flex flex-col items-center justify-center gap-3 cursor-pointer group"
              >
                <Gift className="h-8 w-8 text-[hsl(var(--vivid-yellow))]" />
                <h3 className="text-sm font-bold tracking-wider text-foreground whitespace-pre-line">
                  {t('pricing.renewalFull')}
                </h3>
              </button>
            ) : (
              <div className="w-full flex flex-col gap-3">
                <div className="flex items-center gap-2 justify-center">
                  <Gift className="h-5 w-5 text-[hsl(var(--vivid-yellow))]" />
                  <h3 className="text-sm font-bold tracking-wider text-foreground">REGALA</h3>
                </div>

                <input
                  type="email"
                  placeholder="Email destinatario"
                  value={giftEmail}
                  onChange={(e) => setGiftEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <select
                  value={giftPlan}
                  onChange={(e) => setGiftPlan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {giftPlans.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>

                <Button
                  size="sm"
                  className="w-full text-xs gap-1"
                  onClick={handleSendGift}
                  disabled={sending}
                >
                  {sending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Send className="h-3 w-3" />
                  )}
                  {sending ? "Invio..." : "Invia Regalo 🎁"}
                </Button>

                <button
                  onClick={() => setGiftOpen(false)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Annulla
                </button>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Store-only notice + badges */}
        <div className="mt-10 flex flex-col items-center gap-4">
          <p className="text-sm text-muted-foreground text-center font-medium">
            {isNativeIOS
              ? "I piani sono acquistabili esclusivamente tramite l'App Store"
              : isNativeAndroid
                ? "I piani sono acquistabili esclusivamente tramite Google Play"
                : "I piani sono acquistabili esclusivamente tramite gli Store ufficiali"}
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

          {/* Apple-required subscription disclosure */}
          <div className="mt-6 max-w-2xl text-center text-xs text-muted-foreground leading-relaxed space-y-2">
            <p>
              {isNativeAndroid
                ? "Google Play conferma prezzo, durata e disponibilità della prova prima dell’acquisto. Se confermata, il pagamento avviene alla fine della prova salvo disdetta; altrimenti alla conferma. Puoi gestire o annullare l’abbonamento da Google Play."
                : "L’App Store conferma prezzo, durata e disponibilità della prova prima dell’acquisto. Se confermata, il pagamento avviene alla fine della prova salvo disdetta; altrimenti alla conferma. Il rinnovo è automatico: annulla almeno 24 ore prima della scadenza dalle impostazioni degli abbonamenti Apple."}
            </p>
            <p>
              <a href="/privacy-eula#eula" className="text-primary underline font-medium">Termini di Uso (EULA)</a>
              {" · "}
              <a href="/privacy-eula#privacy" className="text-primary underline font-medium">Informativa Privacy</a>
            </p>
          </div>

          {/* Apple 5.1.1(v): nota registrazione opzionale + Ripristina acquisti su iOS native */}
          {isNativeIOS && (
            <div className="mt-4 max-w-2xl mx-auto text-center space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                La registrazione è <strong>facoltativa</strong>. Puoi acquistare un piano senza creare un account.
                Registrati solo se vuoi accedere ai tuoi acquisti da più dispositivi o sincronizzare i tuoi contenuti.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleGuestRestore}
                disabled={iapLoading}
                className="mx-auto"
              >
                {iapLoading ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <RotateCcw className="h-3 w-3 mr-2" />}
                Ripristina acquisti
              </Button>
            </div>
          )}

        </div>

      </div>
    </section>
  );
};

export default PricingSection;
