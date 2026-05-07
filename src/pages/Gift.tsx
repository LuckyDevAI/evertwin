import { useState, useEffect } from "react";
import SEOHead from "@/components/SEOHead";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarfieldBackground from "@/components/StarfieldBackground";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Gift as GiftIcon, Send, Loader2, Check, Crown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useIsNativeIOS } from "@/hooks/useIsNativeApp";
import immortalBadge from "@/assets/immortal-gemini-badge.webp";

const GIFT_PLANS = [
  { value: "argento", label: "ARGENTO", storage: "5 GB", price: "10", period: "/anno" },
  { value: "oro", label: "ORO", storage: "15 GB", price: "20", period: "/anno", popular: true },
  { value: "platino", label: "PLATINO", storage: "30 GB", price: "30", period: "/anno" },
  { value: "palladio", label: "PALLADIO", storage: "70 GB", price: "50", period: "/anno" },
  { value: "uranio", label: "URANIO", storage: "120 GB", price: "70", period: "/anno" },
  { value: "plutonio", label: "PLUTONIO", storage: "200 GB", price: "100", period: "/anno" },
  { value: "einstenio", label: "EINSTENIO", storage: "300 GB", price: "991", period: "/lifetime", isLifetime: true },
];

const Gift = () => {
  const navigate = useNavigate();
  const isNativeIOS = useIsNativeIOS();
  const [email, setEmail] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("oro");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Apple 3.1.1: i regali (acquisti esterni a IAP) non sono ammessi nell'app iOS
  useEffect(() => {
    if (isNativeIOS) navigate("/my-plan", { replace: true });
  }, [isNativeIOS, navigate]);
  if (isNativeIOS) return null;

  const handleSendGift = async () => {
    if (!email || !email.includes("@") || !email.includes(".")) {
      toast.error("Inserisci un'email valida");
      return;
    }

    setSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Devi effettuare il login per regalare un abbonamento");
        navigate("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, first_name")
        .eq("user_id", session.user.id)
        .maybeSingle();

      const senderName = profile?.display_name || profile?.first_name || session.user.email?.split("@")[0] || "Un amico";
      const plan = GIFT_PLANS.find(p => p.value === selectedPlan);

      const { error } = await supabase.functions.invoke("send-gift-email", {
        body: {
          recipientEmail: email.trim(),
          planLabel: plan?.label || "ORO",
          senderName,
        },
      });

      if (error) throw error;

      setSent(true);
      toast.success(`Regalo inviato a ${email}! 🎁`);
    } catch (err: any) {
      toast.error(err.message || "Errore nell'invio del regalo");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen bg-background relative">
        <SEOHead title="Regalo Inviato - Gemello 3AI" description="Il tuo regalo è stato inviato con successo." path="/gift" />
        <StarfieldBackground />
        <Navbar />
        <div className="relative z-10 pt-24 pb-20 px-4 flex flex-col items-center justify-center min-h-[70vh]">
          <Card className="max-w-md w-full text-center border-primary/30 bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-10 pb-8 space-y-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                <Check className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-2xl font-bold">Regalo inviato! 🎁</h2>
              <p className="text-muted-foreground">
                Abbiamo inviato l'email a <strong>{email}</strong> con le istruzioni per attivare il piano regalo.
              </p>
              <div className="flex flex-col gap-2 pt-4">
                <Button onClick={() => { setSent(false); setEmail(""); }} variant="outline">
                  Invia un altro regalo
                </Button>
                <Button onClick={() => navigate("/plans")} variant="ghost" className="text-sm">
                  Torna ai piani
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="Regala un Abbonamento - Gemello 3AI"
        description="Regala un abbonamento Gemello 3AI a chi ami. Un dono unico e innovativo per preservare ricordi e identità digitale."
        path="/gift"
      />
      <StarfieldBackground />
      <Navbar />

      <div className="relative z-10 pt-24 pb-20 px-4">
        <div className="max-w-2xl mx-auto space-y-8">

          {/* Header */}
          <div className="text-center space-y-3">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
              <GiftIcon className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold">
              REGALA un abbonamento Gemello 3AI
            </h1>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              Un dono unico e innovativo per chi ami.
            </p>
          </div>

          {/* Plan selection */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground text-center">
              Scegli il piano da regalare
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GIFT_PLANS.map((plan) => (
                <button
                  key={plan.value}
                  type="button"
                  onClick={() => setSelectedPlan(plan.value)}
                  className={`relative w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                    selectedPlan === plan.value
                      ? "border-primary bg-primary/15 ring-2 ring-primary shadow-lg"
                      : plan.popular
                      ? "border-primary/40 bg-primary/5 hover:bg-primary/10"
                      : "border-border bg-card hover:bg-secondary/50"
                  }`}
                >
                  {plan.popular && selectedPlan !== plan.value && (
                    <span className="absolute -top-2 right-3 text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold">
                      Popolare
                    </span>
                  )}
                  {plan.isLifetime && (
                    <img
                      src={immortalBadge}
                      alt="Immortal"
                      className="absolute top-2 right-2 h-10 w-10 object-contain drop-shadow-lg"
                    />
                  )}
                  <div className="flex items-center justify-between pr-8">
                    <div>
                      <p className="font-bold text-sm tracking-wider">{plan.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {plan.storage} storage
                        {plan.isLifetime && " • Forever"}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-extrabold text-primary">€{plan.price}</span>
                      <span className="text-xs text-muted-foreground">{plan.period}</span>
                    </div>
                  </div>
                  {selectedPlan === plan.value && (
                    <div className="absolute top-3 left-3">
                      <Check className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Email + Send */}
          <Card className="border-primary/20 bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-6 pb-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="gift-email">
                  Email del destinatario
                </label>
                <Input
                  id="gift-email"
                  type="email"
                  placeholder="nome@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-base"
                  maxLength={255}
                />
                <p className="text-xs text-muted-foreground">
                  Invieremo un'email con le istruzioni per attivare il piano regalo.
                </p>
              </div>

              <Button
                onClick={handleSendGift}
                disabled={sending || !email}
                className="w-full"
                size="lg"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Invio in corso...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Invia il regalo 🎁
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Info */}
          <p className="text-center text-xs text-muted-foreground max-w-md mx-auto">
            Il destinatario riceverà un'email con le istruzioni per scaricare l'app
            e attivare il piano regalo. Il pagamento verrà gestito tramite l'app.
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Gift;
