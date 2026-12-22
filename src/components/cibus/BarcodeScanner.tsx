import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Flashlight, ZoomIn, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openDevicePermissionSettings, requestDevicePermission } from "@/lib/devicePermissions";

interface Props {
  onScanSuccess: (code: string) => void;
  compact?: boolean;
}

type Caps = MediaTrackCapabilities & { zoom?: { min: number; max: number }; torch?: boolean; focusMode?: string[] };

/** Scanner continuo stile Yuka: resta acceso e legge un prodotto dopo l'altro. */
export function BarcodeScanner({ onScanSuccess, compact = false }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const cbRef = useRef(onScanSuccess);
  cbRef.current = onScanSuccess;
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const [settingsHint, setSettingsHint] = useState<string | null>(null);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hasTorch, setHasTorch] = useState(false);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let controls: IScannerControls | null = null;
    let cancelled = false;
    let last = "", lastAt = 0;
    setError(null);
    setZoomRange(null);
    setHasTorch(false);
    setTorch(false);
    const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 100 });
    const scan = (constraints: MediaStreamConstraints) => reader.decodeFromConstraints(
        constraints,
        video,
        (result) => {
          if (cancelled || !result) return;
          const code = result.getText();
          const now = Date.now();
          // Stesso codice ignorato per 4 secondi, così non si ripete in loop.
          if (code === last && now - lastAt < 4000) return;
          last = code; lastAt = now;
          if (navigator.vibrate) navigator.vibrate(60);
          cbRef.current(code);
        },
      );
    scan({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            // @ts-expect-error advanced focus constraint (supported on Android/Chrome)
            advanced: [{ focusMode: "continuous" }],
          },
        })
      .catch((cause: unknown) => {
        const name = (cause as { name?: string })?.name;
        // Retry only incompatible constraints, never a denied permission.
        if (!cancelled && (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError")) {
          return scan({ audio: false, video: { facingMode: { ideal: "environment" } } });
        }
        throw cause;
      })
      .then(async (c) => {
        controls = c;
        if (cancelled) { c.stop(); return; }
        const stream = videoRef.current?.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks()[0];
        if (!track) return;
        trackRef.current = track;
        const caps = (track.getCapabilities?.() || {}) as Caps;
        const adv: Record<string, unknown> = {};
        if (caps.focusMode?.includes("continuous")) adv.focusMode = "continuous";
        if (caps.zoom && caps.zoom.max > 1) {
          setZoomRange({ min: caps.zoom.min, max: caps.zoom.max });
          const z = Math.min(2, caps.zoom.max);
          adv.zoom = z;
          setZoom(z);
        }
        if (caps.torch) setHasTorch(true);
        if (Object.keys(adv).length) {
          try { await track.applyConstraints({ advanced: [adv as MediaTrackConstraintSet] }); } catch { /* ignore */ }
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const name = (cause as { name?: string })?.name;
        setError(name === "NotFoundError" ? "Nessuna fotocamera disponibile sul dispositivo."
          : name === "NotReadableError" || name === "TrackStartError" ? "La fotocamera è occupata o non disponibile. Chiudi le altre app che la usano e riprova."
          : name === "NotAllowedError" || name === "SecurityError" ? "Accesso alla fotocamera non autorizzato. Consenti l'accesso oppure apri le impostazioni."
          : "Impossibile avviare la fotocamera. Controlla il permesso e riprova.");
      });
    return () => { cancelled = true; controls?.stop(); trackRef.current = null; };
  }, [attempt]);

  const activateCamera = async () => {
    if (requesting) return;
    setRequesting(true);
    setSettingsHint(null);
    try {
      const permission = await requestDevicePermission("camera");
      if (permission === "granted") {
        setError(null);
        setAttempt((a) => a + 1);
      } else {
        setError("La fotocamera non è autorizzata. Usa Apri impostazioni per consentire l'accesso; poi riprova.");
      }
    } catch {
      setError("Impossibile richiedere la fotocamera. Controlla le impostazioni e riprova.");
    } finally { setRequesting(false); }
  };

  const openSettings = async () => {
    const opened = await openDevicePermissionSettings();
    setSettingsHint(opened
      ? "Dopo aver autorizzato la fotocamera, torna qui e premi Attiva fotocamera."
      : "Apri le impostazioni del telefono → Applicazioni → Gemello AGI → Autorizzazioni → Fotocamera. Nel browser, usa le autorizzazioni del sito. Se la voce manca, occorre un pacchetto aggiornato dell'app.");
  };

  const applyZoom = async (z: number) => {
    setZoom(z);
    try { await trackRef.current?.applyConstraints({ advanced: [{ zoom: z } as MediaTrackConstraintSet] }); } catch { /* ignore */ }
  };
  const toggleTorch = async () => {
    const t = !torch;
    setTorch(t);
    try { await trackRef.current?.applyConstraints({ advanced: [{ torch: t } as MediaTrackConstraintSet] }); } catch { /* ignore */ }
  };

  if (error) {
    return (
      <div className={compact ? "h-full overflow-y-auto scrollbar-hide rounded-lg border border-border bg-card p-3 text-center space-y-2" : "rounded-2xl border border-border bg-card p-5 text-center space-y-3"}>
        <Camera className={compact ? "h-6 w-6 mx-auto text-muted-foreground" : "h-10 w-10 mx-auto text-muted-foreground"} />
        <p className="text-sm">{error}</p>
        {!compact && <p className="text-xs text-muted-foreground">Se il telefono non chiede nulla, attiva la fotocamera nelle impostazioni dell'app.</p>}
        <Button className="w-full h-12" disabled={requesting} onClick={activateCamera}>{requesting ? "Richiesta in corso…" : "Attiva fotocamera"}</Button>
        <Button variant="outline" className="w-full h-12" onClick={openSettings}>Apri impostazioni</Button>
        {settingsHint && <p role="status" className="text-xs text-muted-foreground">{settingsHint}</p>}
      </div>
    );
  }

  const zooms: number[] = [];

  return (
    <div className={compact ? "relative w-full" : "space-y-3 w-full max-w-sm mx-auto"}>
      <div className={compact ? "relative w-full aspect-[2/1] rounded-lg overflow-hidden bg-muted" : "relative w-full rounded-2xl overflow-hidden bg-muted aspect-[4/3]"}>
        <video ref={videoRef} aria-label="Fotocamera scanner" className="w-full h-full object-cover" muted playsInline autoPlay />
        <div className="pointer-events-none absolute inset-x-8 top-[20%] bottom-[20%] rounded-xl border-2 border-primary/80" />
        <div className="pointer-events-none absolute inset-x-12 top-1/2 h-0.5 bg-primary animate-pulse" />
      </div>
      {!compact && <p className="text-xs text-center text-muted-foreground">Inquadra un prodotto dopo l'altro: lo scanner resta sempre acceso.</p>}
      {(zooms.length > 1 || hasTorch) && (
        <div className={compact ? "absolute right-2 bottom-2 flex gap-2" : "flex justify-center gap-2"}>
          {zooms.map((z) => (
            <Button key={z} size="sm" variant={Math.round(zoom) === z ? "default" : "outline"} className="h-11 min-w-14" onClick={() => applyZoom(z)}>
              <ZoomIn className="h-4 w-4 mr-1" />{z}x
            </Button>
          ))}
          {hasTorch && (
            <Button size="sm" variant={torch ? "default" : "outline"} className="h-11" onClick={toggleTorch} aria-label="Torcia">
              <Flashlight className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
