import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import appStoreBadge from "@/assets/app-store-badge.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";

const Store = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <img
            src="/pwa-icon-512.png"
            alt="EternyTwin"
            className="w-24 h-24 mx-auto rounded-2xl shadow-lg mb-4"
          />
          <h1 className="font-display text-2xl font-bold">Scarica EternyTwin</h1>
          <p className="text-muted-foreground mt-2">
            Disponibile su App Store e Google Play
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-transform hover:scale-105"
          >
            <img src={appStoreBadge} alt="Scarica su App Store" className="h-14" />
          </a>
          <a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-transform hover:scale-105"
          >
            <img src={googlePlayBadge} alt="Disponibile su Google Play" className="h-14" />
          </a>
        </div>

        <p className="text-xs text-muted-foreground">
          Puoi anche installare la versione web dalla pagina{" "}
          <button onClick={() => navigate("/install")} className="text-primary underline">
            Installa
          </button>
        </p>

        <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          Torna indietro
        </Button>
      </div>
    </div>
  );
};

export default Store;
