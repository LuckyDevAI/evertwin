import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";

interface Props {
  onScanSuccess: (code: string) => void;
}

/** Legge EAN-13/EAN-8/UPC dalla fotocamera posteriore. */
export function BarcodeScanner({ onScanSuccess }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let controls: IScannerControls | null = null;
    let done = false;
    const reader = new BrowserMultiFormatReader();
    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        videoRef.current!,
        (result) => {
          if (result && !done) {
            done = true;
            controls?.stop();
            onScanSuccess(result.getText());
          }
        },
      )
      .then((c) => {
        controls = c;
        if (done) c.stop();
      })
      .catch(() => setError("Impossibile accedere alla fotocamera. Controlla i permessi."));
    return () => controls?.stop();
  }, [onScanSuccess]);

  if (error) return <p className="text-destructive text-center p-4">{error}</p>;

  return (
    <div className="relative w-full max-w-sm mx-auto rounded-2xl overflow-hidden bg-muted aspect-[4/3]">
      <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
      <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 bg-primary shadow-[0_0_12px_hsl(var(--primary))]" />
    </div>
  );
}
