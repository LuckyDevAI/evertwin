import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Map, ExternalLink, Lock } from "lucide-react";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";

const pages = [
  { path: "/", label: "Landing Page", description: "Pagina di atterraggio principale" },
  { path: "/download", label: "Download", description: "Scarica l'app e prova gratis Gemello AGI" },
  { path: "/explore", label: "Esplora", description: "Giochi, timer, workout e assistenti AI senza registrazione" },
  { path: "/plans", label: "Piani", description: "Piani di abbonamento disponibili" },
  { path: "/faq", label: "F.A.Q.", description: "Domande frequenti e assistenza" },
  { path: "/install", label: "Installazione", description: "Guida all'installazione dell'app" },
  { path: "/store", label: "Store", description: "Scarica l'app per il tuo dispositivo" },
  { path: "/contact", label: "Contatti", description: "Come raggiungerci" },
  { path: "/gift", label: "Gift", description: "Regala un abbonamento Gemello AGI" },
  { path: "/privacy-eula", label: "Privacy, Termini & EULA", description: "Informativa privacy, termini e licenza d'uso" },
  { path: "/delete-account", label: "Eliminazione account", description: "Richiesta di cancellazione account e dati" },
  { path: "/csae-policy", label: "CSAE Policy", description: "Politica sulla sicurezza dei minori" },
];

const Sitemap = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Sitemap"
          description="Mappa completa delle pagine pubbliche indicizzabili di Gemello AGI."
        path="/sitemap"
      />
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Map className="h-6 w-6 text-primary" />
              Sitemap
            </h1>
            <p className="text-sm text-muted-foreground">Mappa completa del sito</p>
          </div>
        </div>

        <div className="space-y-2">
          {pages.map((page) => (
            <a
              key={page.path}
              href={page.path}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                    {page.label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{page.description}</p>
              </div>
              <div className="flex items-center gap-2 ml-3 shrink-0">
                <code className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{page.path}</code>
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </a>
          ))}
        </div>

        <div className="text-center">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors underline"
          >
            Visualizza sitemap.xml
          </a>
        </div>
      </div>

      <AppFooter />
    </div>
  );
};

export default Sitemap;
