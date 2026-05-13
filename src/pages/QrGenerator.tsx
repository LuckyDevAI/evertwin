import { useState, useRef, useEffect, useCallback } from "react";
import QRCode from "qrcode";
import SEOHead from "@/components/SEOHead";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StarfieldBackground from "@/components/StarfieldBackground";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Download, QrCode } from "lucide-react";
import logoGemini from "@/assets/logo-gemini.png";

type Style = "red" | "green" | "white";

const STYLES: Record<Style, { fg: string; bg: string; label: string }> = {
  red:   { fg: "#FF0503", bg: "#FFFFFF", label: "Rosso vivido" },
  green: { fg: "#05FF03", bg: "#FFFFFF", label: "Verde vivido" },
  white: { fg: "#FFFFFF", bg: "#0F172A", label: "Bianco su scuro" },
};

const QrGeneratorPage = () => {
  const [text, setText] = useState("https://evertwin.ai");
  const [size, setSize] = useState(740);
  const [style, setStyle] = useState<Style>("green");
  const [withLogo, setWithLogo] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  const render = useCallback(async () => {
    setError(null);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const value = text.trim();
    if (!value) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    try {
      const { fg, bg } = STYLES[style];
      await QRCode.toCanvas(canvas, value, {
        width: size,
        margin: 2,
        errorCorrectionLevel: "H",
        color: { dark: fg, light: bg },
      });

      if (withLogo) {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = logoGemini;
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error("Logo non caricato"));
        });
        const logoSize = Math.round(size * 0.22);
        const pad = Math.round(logoSize * 0.12);
        const boxSize = logoSize + pad * 2;
        const x = Math.round((size - boxSize) / 2);
        const y = Math.round((size - boxSize) / 2);
        // backdrop per leggibilità
        ctx.fillStyle = bg === "#FFFFFF" ? "#FFFFFF" : "#0F172A";
        const r = 12;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + boxSize, y, x + boxSize, y + boxSize, r);
        ctx.arcTo(x + boxSize, y + boxSize, x, y + boxSize, r);
        ctx.arcTo(x, y + boxSize, x, y, r);
        ctx.arcTo(x, y, x + boxSize, y, r);
        ctx.closePath();
        ctx.fill();
        ctx.drawImage(img, x + pad, y + pad, logoSize, logoSize);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore generazione QR");
    }
  }, [text, size, style, withLogo]);

  useEffect(() => {
    render();
  }, [render]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qr-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  return (
    <div className="min-h-screen bg-background relative">
      <SEOHead
        title="Generatore QR Code"
        description="Crea QR code personalizzati con URL o testo, scegli dimensione, stile colore e logo Gemello 3AI al centro."
        path="/qr-generator"
      />
      <StarfieldBackground />
      <Navbar />
      <main className="relative z-10 pt-24 pb-16 container mx-auto px-4 max-w-5xl">
        <header className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-primary text-sm uppercase tracking-wider mb-3">
            <QrCode className="h-4 w-4" /> Generatore QR
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">
            Crea il tuo QR Code
          </h1>
          <p className="text-muted-foreground mt-2 max-w-xl mx-auto">
            Inserisci un URL o testo, scegli dimensione e stile.
          </p>
        </header>

        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Form */}
          <div className="space-y-6 rounded-2xl border border-primary/20 bg-card/40 backdrop-blur p-6">
            <div className="space-y-2">
              <Label htmlFor="qr-text">URL o testo</Label>
              <Input
                id="qr-text"
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 1000))}
                placeholder="https://evertwin.ai"
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground">
                {text.length}/1000 caratteri
              </p>
            </div>

            <div className="space-y-2">
              <Label>Dimensione: {size}px</Label>
              <Slider
                value={[size]}
                onValueChange={(v) => setSize(v[0])}
                min={256}
                max={1536}
                step={32}
              />
            </div>

            <div className="space-y-3">
              <Label>Stile colore</Label>
              <RadioGroup
                value={style}
                onValueChange={(v) => setStyle(v as Style)}
                className="grid grid-cols-3 gap-2"
              >
                {(Object.keys(STYLES) as Style[]).map((k) => {
                  const s = STYLES[k];
                  return (
                    <Label
                      key={k}
                      htmlFor={`style-${k}`}
                      className="flex flex-col items-center gap-2 rounded-xl border border-border p-3 cursor-pointer hover:bg-muted/40 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/10"
                    >
                      <RadioGroupItem value={k} id={`style-${k}`} className="sr-only" />
                      <div
                        className="w-10 h-10 rounded-md border border-border"
                        style={{ background: s.bg }}
                      >
                        <div
                          className="w-full h-full rounded-md"
                          style={{
                            background: `repeating-linear-gradient(45deg, ${s.fg} 0 4px, ${s.bg} 4px 8px)`,
                          }}
                        />
                      </div>
                      <span className="text-xs">{s.label}</span>
                    </Label>
                  );
                })}
              </RadioGroup>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <Label htmlFor="with-logo" className="cursor-pointer">Logo al centro</Label>
                <p className="text-xs text-muted-foreground">Logo Gemello 3AI</p>
              </div>
              <Switch id="with-logo" checked={withLogo} onCheckedChange={setWithLogo} />
            </div>

            <Button onClick={handleDownload} className="w-full" size="lg">
              <Download className="h-4 w-4 mr-2" />
              Scarica PNG
            </Button>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          {/* Anteprima */}
          <div className="rounded-2xl border border-primary/20 bg-card/40 backdrop-blur p-6 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="max-w-full h-auto rounded-lg shadow-lg"
              style={{ imageRendering: "pixelated" }}
            />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default QrGeneratorPage;
