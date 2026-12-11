import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import { currentPromoArchive } from "@/lib/promoArchive";

const LANGUAGES: { code: string; label: string; flag: string }[] = [
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "en-us", label: "English (US)", flag: "🇺🇸" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱" },
  { code: "pl", label: "Polski", flag: "🇵🇱" },
  { code: "sv", label: "Svenska", flag: "🇸🇪" },
  { code: "da", label: "Dansk", flag: "🇩🇰" },
  { code: "no", label: "Norsk", flag: "🇳🇴" },
  { code: "fi", label: "Suomi", flag: "🇫🇮" },
];

const BUCKET = "promo-banners";

async function downloadFile(path: string, filename: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 600);
  if (error || !data?.signedUrl) throw error ?? new Error("URL non disponibile");
  // Fetch as blob to force download (avoid opening in tab)
  const res = await fetch(data.signedUrl);
  if (!res.ok) throw new Error("Download non disponibile");
  const bytes = currentPromoArchive(new Uint8Array(await res.arrayBuffer()));
  const blob = new Blob([bytes as BlobPart], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const AdminBanners = () => {
  const [loading, setLoading] = useState<string | null>(null);

  const handleDownload = async (path: string, filename: string) => {
    setLoading(path);
    try {
      await downloadFile(path, filename);
      toast.success(`Scaricato ${filename}`);
    } catch (e: any) {
      toast.error(`Errore: ${e?.message ?? "download fallito"}`);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Banner Promozionali — Admin" description="Download banner IAP per lingua" path="/admin/banners" />
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold">Banner Promozionali</h1>
          <p className="text-muted-foreground text-sm">
            Scarica i banner dei 6 piani attuali per ogni lingua in un solo clic.
            Ogni ZIP contiene i banner Oro, Platino, Palladio, Uranio, Plutonio ed Einstenio LifeTime. Le grafiche dei piani ritirati e i vecchi riepiloghi sono esclusi.
          </p>
        </header>

        <Card className="border-primary/40 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-5 w-5 text-primary" />
              Pacchetto completo
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Tutti i banner, tutte le lingue</p>
              <p className="text-xs text-muted-foreground">
                13 lingue × 6 banner dei piani attuali
              </p>
            </div>
            <Button
              onClick={() => handleDownload("banners-ALL.zip", "evertwin-banners-ALL.zip")}
              disabled={loading === "banners-ALL.zip"}
              size="lg"
            >
              {loading === "banners-ALL.zip" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Scarica tutto
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LANGUAGES.map((lang) => {
            const path = `banners-${lang.code}.zip`;
            const isLoading = loading === path;
            return (
              <Card key={lang.code}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="text-2xl">{lang.flag}</span>
                    <span>{lang.label}</span>
                    <span className="text-xs text-muted-foreground uppercase">({lang.code})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => handleDownload(path, `evertwin-banners-${lang.code}.zip`)}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    ZIP banner {lang.code.toUpperCase()}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminBanners;
