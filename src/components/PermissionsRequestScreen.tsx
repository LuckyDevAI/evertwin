import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Bell, MapPin, Mic, Camera, Image, CheckCircle2, XCircle, Loader2, ShieldCheck, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import OneSignal from "react-onesignal";
import { supabase } from "@/integrations/supabase/client";

export const PERMISSIONS_KEY = "gemello_permissions_done";

interface PermissionItem {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  status: "pending" | "granted" | "denied" | "unavailable";
}

interface PermissionsRequestScreenProps {
  onComplete: () => void;
}

const PermissionsRequestScreen = ({ onComplete }: PermissionsRequestScreenProps) => {
  const [permissions, setPermissions] = useState<PermissionItem[]>([
    {
      id: "notifications",
      label: "Notifiche Push",
      description: "Ricevi promemoria, avvisi e messaggi dal tuo Gemello anche a schermo spento",
      icon: <Bell className="h-6 w-6" />,
      status: "pending",
    },
    {
      id: "microphone",
      label: "Microfono",
      description: "Il microfono è utilizzato per: (1) registrare messaggi vocali da inviare al tuo Gemello Digitale, (2) dettare testi tramite riconoscimento vocale Speech-to-Text, (3) impartire comandi vocali all'assistente AI, (4) acquisire campioni audio per la clonazione della tua voce. Esempio: premi il pulsante 🎤 nella chat per registrare un messaggio vocale che verrà trascritto e inviato al tuo Gemello. L'audio viene elaborato localmente sul dispositivo o inviato in modo crittografato (TLS) ai nostri server per la trascrizione e non viene mai condiviso con terze parti.",
      icon: <Mic className="h-6 w-6" />,
      status: "pending",
    },
    {
      id: "camera",
      label: "Fotocamera",
      description: "La fotocamera è utilizzata per: (1) scattare foto da impostare come immagine del profilo, (2) registrare video-ricordi da conservare nella tua galleria personale, (3) scansionare codici QR o a barre per le carte fedeltà. Esempio: nella sezione Profilo, tocca l'avatar per scattare una nuova foto profilo direttamente dalla fotocamera. Le immagini e i video acquisiti sono salvati in modo crittografato nel tuo archivio privato e non vengono mai condivisi con terze parti.",
      icon: <Camera className="h-6 w-6" />,
      status: "pending",
    },
    {
      id: "photos",
      label: "Libreria Foto",
      description: "L'accesso alla libreria fotografica è utilizzato per: (1) selezionare immagini da impostare come foto del profilo, (2) caricare foto nella galleria dei ricordi personali, (3) salvare immagini generate dall'AI o esportare ricordi sul dispositivo. Esempio: tocca 'Aggiungi ricordo' e seleziona una foto dalla galleria. Le immagini sono caricate in modo crittografato (TLS) e non vengono mai condivise con terze parti.",
      icon: <Image className="h-6 w-6" />,
      status: "pending",
    },
    {
      id: "location",
      label: "Posizione",
      description: "Meteo locale e previsioni personalizzate per la tua zona",
      icon: <MapPin className="h-6 w-6" />,
      status: "pending",
    },
  ]);

  const [requesting, setRequesting] = useState<string | null>(null);
  const [allDone, setAllDone] = useState(false);

  const updatePermission = useCallback(
    (id: string, status: "granted" | "denied" | "unavailable") => {
      setPermissions((prev) => {
        const updated = prev.map((p) => (p.id === id ? { ...p, status } : p));
        const allResolved = updated.every((p) => p.status !== "pending");
        if (allResolved) setAllDone(true);
        return updated;
      });
    },
    [],
  );

  const requestPermission = async (id: string) => {
    setRequesting(id);

    try {
      switch (id) {
        case "notifications": {
          if (!("Notification" in window)) {
            updatePermission(id, "unavailable");
            break;
          }
          // Try OneSignal native prompt first
          try {
            const perm = await Notification.requestPermission();
            if (perm === "granted") {
              // Also login to OneSignal with user id
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                try {
                  await OneSignal.login(user.id);
                  OneSignal.User.addTag("user_id", user.id);
                } catch { /* OneSignal may not be ready */ }
              }
              updatePermission(id, "granted");
              toast.success("Notifiche push attivate! 🔔");
            } else {
              updatePermission(id, "denied");
            }
          } catch {
            updatePermission(id, "denied");
          }
          break;
        }

        case "microphone": {
          if (!navigator.mediaDevices?.getUserMedia) {
            updatePermission(id, "unavailable");
            break;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((t) => t.stop());
            updatePermission(id, "granted");
            toast.success("Microfono attivato! 🎤");
          } catch {
            updatePermission(id, "denied");
          }
          break;
        }

        case "camera": {
          if (!navigator.mediaDevices?.getUserMedia) {
            updatePermission(id, "unavailable");
            break;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            stream.getTracks().forEach((t) => t.stop());
            updatePermission(id, "granted");
            toast.success("Fotocamera attivata! 📷");
          } catch {
            updatePermission(id, "denied");
          }
          break;
        }

        case "photos": {
          // Photo library access is handled natively by WebToNative; on web we auto-grant
          updatePermission(id, "granted");
          toast.success("Libreria foto attivata! 🖼️");
          break;
        }

        case "location": {
          if (!("geolocation" in navigator)) {
            updatePermission(id, "unavailable");
            break;
          }
          try {
            await new Promise<GeolocationPosition>((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
            });
            updatePermission(id, "granted");
            toast.success("Posizione attivata! 📍");
          } catch {
            updatePermission(id, "denied");
          }
          break;
        }
      }
    } catch {
      updatePermission(id, "denied");
    } finally {
      setRequesting(null);
    }
  };

  const requestAll = async () => {
    const pending = permissions.filter((p) => p.status === "pending");
    for (const p of pending) {
      await requestPermission(p.id);
    }
  };

  const handleComplete = () => {
    localStorage.setItem(PERMISSIONS_KEY, "true");
    onComplete();
  };

  const grantedCount = permissions.filter((p) => p.status === "granted").length;

  return (
    <div className="fixed inset-0 z-[9999] bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-2">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Autorizzazioni</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Per offrirti la migliore esperienza, il tuo Gemello Digitale ha bisogno di alcune autorizzazioni.
            Puoi modificarle in qualsiasi momento dalle impostazioni.
          </p>
        </div>

        {/* Permission Cards */}
        <div className="space-y-3">
          {permissions.map((perm) => {
            const isRequesting = requesting === perm.id;
            const isGranted = perm.status === "granted";
            const isDenied = perm.status === "denied";
            const isUnavailable = perm.status === "unavailable";
            const isPending = perm.status === "pending";

            return (
              <Card
                key={perm.id}
                className={`transition-all duration-200 ${
                  isGranted
                    ? "border-green-500/50 bg-green-500/5"
                    : isDenied
                    ? "border-destructive/30 bg-destructive/5"
                    : isUnavailable
                    ? "border-muted opacity-50"
                    : "border-border"
                }`}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div
                    className={`flex-shrink-0 ${
                      isGranted ? "text-green-500" : isDenied ? "text-destructive" : "text-primary"
                    }`}
                  >
                    {perm.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{perm.label}</p>
                    <p className="text-xs text-muted-foreground leading-snug mt-0.5">{perm.description}</p>
                  </div>
                  <div className="flex-shrink-0">
                    {isRequesting ? (
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    ) : isGranted ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : isDenied ? (
                      <XCircle className="h-5 w-5 text-destructive" />
                    ) : isUnavailable ? (
                      <span className="text-[10px] text-muted-foreground">N/D</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1"
                        onClick={() => requestPermission(perm.id)}
                        disabled={!!requesting}
                      >
                        Attiva
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          {!allDone && (
            <Button
              onClick={requestAll}
              disabled={!!requesting}
              className="w-full gap-2"
              size="lg"
            >
              {requesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Attiva tutte le autorizzazioni
            </Button>
          )}

          <Button
            variant={allDone ? "default" : "ghost"}
            onClick={handleComplete}
            className={`w-full gap-2 ${allDone ? "" : "text-muted-foreground"}`}
            size="lg"
          >
            {allDone ? (
              <>
                Continua <ChevronRight className="h-4 w-4" />
              </>
            ) : (
              "Salta per ora"
            )}
          </Button>

          {grantedCount > 0 && !allDone && (
            <p className="text-center text-xs text-muted-foreground">
              {grantedCount}/{permissions.length} autorizzazioni attivate
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PermissionsRequestScreen;
