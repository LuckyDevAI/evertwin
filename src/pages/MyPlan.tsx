import SEOHead from "@/components/SEOHead";
import SubscriptionManager from "@/components/SubscriptionManager";
import SubscriptionTrialTerms from "@/components/SubscriptionTrialTerms";
import { isFreeAccess } from "@/lib/subscriptionRules";
import AppFooter from "@/components/AppFooter";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/hooks/useLanguage";
import { useAccountStatus } from "@/hooks/useAccountStatus";
import { useIsNativeIOS, useIsNativeAndroid } from "@/hooks/useIsNativeApp";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Crown, Loader2, Snowflake, Clock } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { it, enUS, es, fr, de } from "date-fns/locale";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import immortalBadge from "@/assets/immortal-gemini-badge.webp";
import { APP_STORE_EXTERNAL_URL, GOOGLE_PLAY_EXTERNAL_URL, openAppStore, openGooglePlay } from "@/lib/storeLinks";

const ALL_PLANS = [
  { plan: "oro", label: "ORO", storageGb: 15, priceYearly: 20, isLifetime: false, lifetimePrice: null },
  { plan: "platino", label: "PLATINO", storageGb: 30, priceYearly: 30, isLifetime: false, lifetimePrice: null },
  { plan: "palladio", label: "PALLADIO", storageGb: 70, priceYearly: 50, isLifetime: false, lifetimePrice: null },
  { plan: "uranio", label: "URANIO", storageGb: 120, priceYearly: 70, isLifetime: false, lifetimePrice: null },
  { plan: "plutonio", label: "PLUTONIO", storageGb: 200, priceYearly: 100, isLifetime: false, lifetimePrice: null },
  { plan: "einstenio", label: "EINSTENIO", storageGb: 300, priceYearly: 0, isLifetime: true, lifetimePrice: 991 },
];

const Plans = () => {
  const { t, currentLanguage } = useLanguage();
  const isNativeIOS = useIsNativeIOS();
  const isNativeAndroid = useIsNativeAndroid();
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sub, setSub] = useState<any>(null);

  const { daysLeft, isFrozen } = useAccountStatus(userId ?? undefined);
  const dateLocale = { it, en: enUS, es, fr, de }[currentLanguage] || it;

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate("/");
        return;
      }
      setUserId(session.user.id);

      const { data } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("is_active", true)
        .maybeSingle();

      setSub(data);
      setLoading(false);
    };
    init();
  }, [navigate]);

  if (loading || !userId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const expiresAt = sub?.expires_at ? new Date(sub.expires_at) : null;
  const daysUntilExpiry = expiresAt ? differenceInDays(expiresAt, new Date()) : null;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Piani e Abbonamenti"
        description="Scegli il piano Gemello AGI perfetto per te. Dalla versione gratuita ai piani lifetime con storage illimitato."
        path="/plans"
        noindex
      />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/home")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Crown className="h-6 w-6 text-primary" />
              {t('sub.title') || "Abbonamento"}
            </h1>
          </div>
        </div>

        {/* Account Status Banner */}
        {isFrozen && (
          <Card className="border-destructive bg-destructive/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Snowflake className="h-6 w-6 text-destructive shrink-0" />
              <div>
                <p className="font-semibold text-destructive">Account Congelato</p>
                <p className="text-sm text-muted-foreground">
                  Il tuo piano gratuito è terminato. Scegli un abbonamento per riattivare il tuo account.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!isFrozen && isFreeAccess(sub?.plan) && daysLeft !== null && (
          <Card className="border-yellow-500/50 bg-yellow-500/10">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-6 w-6 text-yellow-600 shrink-0" />
              <div>
                <p className="font-semibold text-yellow-700">Accesso gratuito</p>
                <p className="text-sm text-muted-foreground">
                  {daysLeft > 0
                    ? `Ti restano ${daysLeft} giorni di accesso gratuito.`
                    : "Ultimo giorno di accesso gratuito!"}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Current Plan Info */}
        <SubscriptionTrialTerms />
        {sub && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Piano attuale</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Piano</span>
                <Badge variant="outline" className="uppercase font-bold">
                  {sub.plan}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Spazio</span>
                <span className="text-sm font-medium">{sub.storage_limit_gb} GB</span>
              </div>
              {sub.price_yearly > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Prezzo</span>
                  <span className="text-sm font-medium">€{sub.price_yearly}/anno</span>
                </div>
              )}
              {expiresAt && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Scadenza</span>
                  <div className="text-right">
                    <span className="text-sm font-medium">
                      {format(expiresAt, "dd MMM yyyy", { locale: dateLocale })}
                    </span>
                    {daysUntilExpiry !== null && daysUntilExpiry >= 0 && (
                      <p className={`text-[10px] ${daysUntilExpiry <= 7 ? "text-destructive font-semibold" : "text-muted-foreground"}`}>
                        {daysUntilExpiry} giorni rimanenti
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Upgrade Plans — su iOS native usiamo direttamente SubscriptionManager (IAP) sotto */}
        {!isNativeIOS && sub && (() => {
          const upgradePlans = ALL_PLANS.filter(p => p.storageGb > sub.storage_limit_gb);
          if (upgradePlans.length === 0) return null;
          return (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Crown className="h-5 w-5 text-primary" />
                  Piani di upgrade disponibili
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {upgradePlans.map((plan) => (
                  <div
                    key={plan.plan}
                    className={`relative flex items-center justify-between p-3 rounded-lg border transition-colors ${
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
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">
                        {plan.isLifetime ? `€ ${plan.lifetimePrice} LifeTime` : `€ ${plan.priceYearly}/anno`}
                      </span>
                      {plan.isLifetime && (
                        <img src={immortalBadge} alt={t("pricing.badge")} className="h-12 w-12 object-contain" />
                      )}
                    </div>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground text-center pt-1">
                  Scarica l'app per effettuare l'upgrade
                </p>
              </CardContent>
            </Card>
          );
        })()}

        {/* Subscription Manager (IAP) */}
        <SubscriptionManager userId={userId} />

        {/* Apple Guideline 3.1.2(c) — Required subscription disclosures */}
        <Card>
          <CardContent className="pt-4 pb-4 space-y-2 text-[11px] text-muted-foreground leading-relaxed">
            <p className="font-semibold text-xs text-foreground">Informazioni sull'abbonamento</p>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Oro</strong> — 15 GB, €20,00/anno, rinnovo automatico annuale.</li>
              <li><strong>Platino</strong> — 30 GB, €30,00/anno, rinnovo automatico annuale.</li>
              <li><strong>Palladio</strong> — 70 GB, €50,00/anno, rinnovo automatico annuale.</li>
              <li><strong>Uranio</strong> — 120 GB, €70,00/anno, rinnovo automatico annuale.</li>
              <li><strong>Plutonio</strong> — 200 GB, €100,00/anno, rinnovo automatico annuale.</li>
            </ul>
            <p>
              Se lo store conferma una prova gratuita, il primo pagamento avviene al termine della prova salvo disdetta; altrimenti alla conferma dell’acquisto.
              L'abbonamento si rinnova automaticamente a meno che il rinnovo automatico non venga
              disattivato almeno 24 ore prima della scadenza del periodo corrente.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a href="/privacy-eula" className="text-primary underline" target="_blank" rel="noopener noreferrer">
                Termini di utilizzo (EULA)
              </a>
              <a href="/privacy-terms" className="text-primary underline" target="_blank" rel="noopener noreferrer">
                Informativa sulla Privacy
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Download App Badges */}
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-4 text-center">
              Scarica l'app per gestire il tuo abbonamento direttamente dallo store
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              {!isNativeAndroid && (
                <a
                  href={APP_STORE_EXTERNAL_URL}
                  onClick={openAppStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-opacity hover:opacity-80"
                >
                  <img
                    src={appStoreBadge}
                    alt="Scarica su App Store"
                    className="h-12"
                  />
                </a>
              )}
              {!isNativeIOS && (
                <a
                  href={GOOGLE_PLAY_EXTERNAL_URL}
                  onClick={openGooglePlay}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-opacity hover:opacity-80"
                >
                  <img
                    src={googlePlayBadge}
                    alt="Scarica su Google Play"
                    className="h-12"
                  />
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      <AppFooter />
    </div>
  );
};

export default Plans;
