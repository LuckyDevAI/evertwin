import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Flashlight, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onScanSuccess: (code: string) => void;
}

type Caps = MediaTrackCapabilities & { zoom?: { min: number; max: number }; torch?: boolean; focusMode?: string[] };

/** Legge EAN-13/EAN-8/UPC dalla fotocamera posteriore, in HD con autofocus continuo. */
export function BarcodeScanner({ onScanSuccess }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hasTorch, setHasTorch] = useState(false);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    let controls: IScannerControls | null = null;
    let done = false;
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
        videoRef.current!,
        (result) => {
          if (result && !done) {
            done = true;
            controls?.stop();
            if (navigator.vibrate) navigator.vibrate(60);
            onScanSuccess(result.getText());
          }
        },
      )
      .then(async (c) => {
        controls = c;
        if (done) { c.stop(); return; }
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
      .catch(() => setError("Impossibile accedere alla fotocamera. Controlla i permessi."));
    return () => controls?.stop();
  }, [onScanSuccess]);

  const applyZoom = async (z: number) => {
    setZoom(z);
    try { await trackRef.current?.applyConstraints({ advanced: [{ zoom: z } as MediaTrackConstraintSet] }); } catch { /* ignore */ }
  };
  const toggleTorch = async () => {
    const t = !torch;
    setTorch(t);
    try { await trackRef.current?.applyConstraints({ advanced: [{ torch: t } as MediaTrackConstraintSet] }); } catch { /* ignore */ }
  };

  if (error) return <p className="text-destructive text-center p-4">{error}</p>;

  const zooms = zoomRange ? [1, 2, 3].filter((z) => z >= zoomRange.min && z <= zoomRange.max) : [];

  return (
    <div className="space-y-3 w-full max-w-sm mx-auto">
      <div className="relative w-full rounded-2xl overflow-hidden bg-muted aspect-[4/3]">
        <video ref={videoRef} className="w-full h-full object-cover" muted playsInline autoPlay />
        <div className="pointer-events-none absolute inset-x-10 top-1/4 bottom-1/4 rounded-xl border-2 border-primary/80" />
        <div className="pointer-events-none absolute inset-x-12 top-1/2 h-0.5 bg-primary" />
      </div>
      <p className="text-xs text-center text-muted-foreground">Tieni il telefono a 20–30 cm dal codice: non avvicinarti troppo.</p>
      {(zooms.length > 1 || hasTorch) && (
        <div className="flex justify-center gap-2">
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
