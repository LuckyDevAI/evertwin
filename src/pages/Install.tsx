import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Download, Check, Smartphone, Monitor, Share } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Detect iOS
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream);

    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setIsInstalled(true));

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <SEOHead
        title="Installa l'App"
        description="Installa Gemello AGI come app dal browser. Funziona offline, veloce e sempre aggiornata."
        path="/install"
      />
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <img
            src="/pwa-icon-512.png"
            alt="Gemello AGI"
            className="w-24 h-24 mx-auto rounded-2xl shadow-lg mb-4"
          />
          <h1 className="font-display text-2xl font-bold">Installa Gemello AGI</h1>
          <p className="text-muted-foreground mt-2">
            Installa l'app sulla tua home screen per un accesso rapido e un'esperienza migliore.
          </p>
        </div>

        {isInstalled ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-primary/10 text-primary">
              <Check className="h-5 w-5" />
              <span className="font-medium">App già installata!</span>
            </div>
            <div>
              <Button onClick={() => navigate("/home")} className="w-full">
                Apri Gemello AGI
              </Button>
            </div>
          </div>
        ) : deferredPrompt ? (
          <Button onClick={handleInstall} size="lg" className="w-full gap-2">
            <Download className="h-5 w-5" />
            Installa App
          </Button>
        ) : isIOS ? (
          <div className="space-y-4 text-left">
            <h3 className="font-semibold text-center">Come installare su iPhone/iPad:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                <Share className="h-5 w-5 mt-0.5 text-primary flex-shrink-0" />
                <p className="text-sm">Tocca il pulsante <strong>Condividi</strong> nella barra di Safari</p>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                <Smartphone className="h-5 w-5 mt-0.5 text-primary flex-shrink-0" />
                <p className="text-sm">Seleziona <strong>"Aggiungi a Home"</strong></p>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                <Check className="h-5 w-5 mt-0.5 text-primary flex-shrink-0" />
                <p className="text-sm">Conferma toccando <strong>"Aggiungi"</strong></p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-left">
            <h3 className="font-semibold text-center">Come installare:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50">
                <Monitor className="h-5 w-5 mt-0.5 text-primary flex-shrink-0" />
                <p className="text-sm">Apri il menu del browser (⋮) e seleziona <strong>"Installa app"</strong> o <strong>"Aggiungi a Home"</strong></p>
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Dopo l'installazione, la tua foto profilo diventerà l'icona dell'app.
        </p>

        <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
          Torna alla pagina principale
        </Button>
      </div>
      <AppFooter />
    </div>
  );
};

export default Install;
