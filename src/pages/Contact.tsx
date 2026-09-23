import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, Globe, MapPin, Copy } from "lucide-react";
import AppFooter from "@/components/AppFooter";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import ContactForm from "@/components/ContactForm";

const Contact = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Contatti"
        description="Contatta il team di Gemello AGI: assistenza tecnica, privacy, eredità digitale, collaborazioni. Risposta entro 48 ore lavorative."
        path="/contact"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contatti Gemello AGI",
          url: "https://gemellodigitale.io/contact",
          mainEntity: {
            "@type": "Organization",
            name: "E.T. – Eterny Twin",
            url: "https://gemellodigitale.io",
            email: "info@evertwin.ai",
            areaServed: "IT",
            contactPoint: [
              {
                "@type": "ContactPoint",
                contactType: "customer support",
                email: "info@evertwin.ai",
                availableLanguage: ["it", "en"],
              },
            ],
          },
        }}
      />

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Mail className="h-6 w-6 text-primary" />
              Contatti
            </h1>
            
          </div>
        </div>

        <div className="grid gap-6">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-lg font-semibold">E.T. – Eterny Twin</h2>
            <div className="space-y-3 text-muted-foreground">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0" />
                <a href="mailto:info@evertwin.ai" className="text-primary hover:underline">
                  info@evertwin.ai
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 text-primary shrink-0" />
                <a href="https://gemellodigitale.io" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  gemellodigitale.io
                </a>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-primary shrink-0" />
                <span>Italia</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h2 className="text-lg font-semibold">Assistenza</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Per domande su privacy, dati personali, EULA o supporto tecnico, scrivi a{" "}
              <a href="mailto:info@evertwin.ai" className="text-primary hover:underline">info@evertwin.ai</a>
              &nbsp;&nbsp;&nbsp;
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText("info@evertwin.ai"); toast.success("Email copiata!"); }}
                className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
                title="Copia email"
              >
                <Copy className="h-4 w-4" />
              </button>
              <br />Rispondiamo entro 48 ore lavorative.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Scrivici dal modulo</h2>
              <p className="text-muted-foreground text-sm">
                Compila i campi: riceviamo il messaggio a info@evertwin.ai e ti rispondiamo via email.
              </p>
            </div>
            <ContactForm target="info" />
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h2 className="text-lg font-semibold">Risoluzione Controversie (ODR)</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Ai sensi del Reg. (UE) n. 524/2013, puoi ricorrere alla piattaforma ODR:{" "}
              <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                ec.europa.eu/consumers/odr
              </a>
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h2 className="text-lg font-semibold">Argomenti più richiesti</h2>
            <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-5">
              <li><a href="/faq" className="text-primary hover:underline">F.A.Q.</a> — risposte rapide su funzioni, voce e memorie</li>
              <li><a href="/plans" className="text-primary hover:underline">Piani e prezzi</a> — piano gratuito, annuali e lifetime</li>
              <li><a href="/privacy-eula" className="text-primary hover:underline">Privacy ed EULA</a> — trattamento dati e condizioni d'uso</li>
              <li><a href="/delete-account" className="text-primary hover:underline">Eliminazione account e dati</a></li>
              <li><a href="/download" className="text-primary hover:underline">Download app</a> — iOS, Android e web</li>
            </ul>
          </div>
        </div>

      </div>
      <AppFooter />
    </div>
  );
};

export default Contact;
