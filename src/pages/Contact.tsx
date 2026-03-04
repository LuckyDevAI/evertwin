import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, Globe, MapPin } from "lucide-react";
import AppFooter from "@/components/AppFooter";

const Contact = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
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
            <p className="text-sm text-muted-foreground">Come raggiungerci</p>
          </div>
        </div>

        <div className="grid gap-6">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-lg font-semibold">E.T. – Eterny Twin</h2>
            <div className="space-y-3 text-muted-foreground">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0" />
                <a href="mailto:info@gemellodigitale.io" className="text-primary hover:underline">
                  info@gemellodigitale.io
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
              <a href="mailto:info@gemellodigitale.io" className="text-primary hover:underline">info@gemellodigitale.io</a>.
              Rispondiamo entro 48 ore lavorative.
            </p>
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
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default Contact;
