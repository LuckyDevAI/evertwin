import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Flashlight, ZoomIn, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 100 });
    reader
      .decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            // @ts-expect-error advanced focus constraint (supported on Android/Chrome)
            advanced: [{ focusMode: "continuous" }],
          },
        },
        video,
        (result) => {
          if (!result) return;
          const code = result.getText();
          const now = Date.now();
          // Stesso codice ignorato per 4 secondi, così non si ripete in loop.
          if (code === last && now - lastAt < 4000) return;
          last = code; lastAt = now;
          if (navigator.vibrate) navigator.vibrate(60);
          cbRef.current(code);
        },
      )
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
      .catch(() => { if (!cancelled) setError("Per scansionare serve il permesso della fotocamera."); });
    return () => { cancelled = true; controls?.stop(); };
  }, [attempt]);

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
        <Button className="w-full h-12" onClick={() => { setError(null); setAttempt((a) => a + 1); }}>Attiva fotocamera</Button>
      </div>
    );
  }

  const zooms = zoomRange ? [1, 2, 3].filter((z) => z >= zoomRange.min && z <= zoomRange.max) : [];

  return (
    <div className={compact ? "relative h-full w-full" : "space-y-3 w-full max-w-sm mx-auto"}>
      <div className={compact ? "relative h-full w-full rounded-lg overflow-hidden bg-muted" : "relative w-full rounded-2xl overflow-hidden bg-muted aspect-[4/3]"}>
        <video ref={videoRef} aria-label="Fotocamera scanner" className="w-full h-full object-cover" muted playsInline autoPlay />
        <div className="pointer-events-none absolute inset-x-10 top-1/4 bottom-1/4 rounded-xl border-2 border-primary/80" />
        <div className="pointer-events-none absolute inset-x-12 top-1/2 h-0.5 bg-primary animate-pulse" />
      </div>
      {!compact && <p className="text-xs text-center text-muted-foreground">Inquadra un prodotto dopo l'altro: lo scanner resta sempre acceso.</p>}
      {(zooms.length > 1 || hasTorch) && (
        <div className={compact ? "absolute inset-x-0 bottom-2 flex justify-center gap-2" : "flex justify-center gap-2"}>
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
