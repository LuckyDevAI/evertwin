import { useCallback, useEffect, useState } from "react";
import { ScanBarcode, Search, Loader2, Trash2, Leaf, FlaskConical, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BarcodeScanner } from "./BarcodeScanner";
import { fetchProduct, scoreLabel, type CibusProduct } from "@/lib/cibus";

interface Scan { id: string; ean: string; name: string | null; brand: string | null; image_url: string | null; score: number | null; }

function ProductCard({ product }: { product: CibusProduct }) {
  const l = scoreLabel(product.score);
  const row = (icon: JSX.Element, label: string, value: number, detail: string) => (
    <div className="flex items-center gap-3 py-2 border-t border-border">
      {icon}
      <div className="flex-1">
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <span className={`h-3 w-3 rounded-full ${scoreLabel(value).cls}`} />
    </div>
  );
  return (
    <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
      <div className="flex gap-4">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="lazy" width={80} height={80} className="h-20 w-20 rounded-xl object-contain bg-background" />
        ) : <div className="h-20 w-20 rounded-xl bg-muted" />}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-lg leading-tight">{product.name}</h3>
          <p className="text-sm text-muted-foreground">{product.brand}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className={`h-4 w-4 rounded-full ${l.cls}`} />
            <span className="font-bold text-xl">{product.score}/100</span>
            <span className="text-sm text-muted-foreground">{l.text}</span>
          </div>
        </div>
      </div>
      {row(<Apple className="h-5 w-5" />, "Nutrizione", product.nutrition, product.nutriscore ? `Nutri-Score ${product.nutriscore}` : "Nutri-Score non disponibile")}
      {row(<FlaskConical className="h-5 w-5" />, "Additivi", product.additives, `${product.additivesCount} additivi`)}
      {row(<Leaf className="h-5 w-5" />, "Biologico", product.organic, product.organic ? "Certificato bio" : "Non bio")}
      <p className="text-[11px] text-muted-foreground">Dati: Open Food Facts. Solo informazioni sul prodotto, non consigli medici.</p>
    </div>
  );
}

export function Cibus() {
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState("");
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<CibusProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [history, setHistory] = useState<Scan[]>([]);

  const loadHistory = useCallback(async () => {
    const { data } = await supabase.from("cibus_scans").select("id,ean,name,brand,image_url,score")
      .eq("is_deleted", false).order("created_at", { ascending: false }).limit(20);
    setHistory((data as Scan[]) || []);
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const lookup = useCallback(async (ean: string) => {
    setScanning(false);
    setLoading(true); setNotFound(false); setProduct(null);
    try {
      const p = await fetchProduct(ean.trim());
      if (!p) { setNotFound(true); return; }
      setProduct(p);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("cibus_scans").insert({ user_id: user.id, ean: p.ean, name: p.name, brand: p.brand, image_url: p.imageUrl, score: p.score });
        loadHistory();
      }
    } catch {
      toast.error("Errore di rete, riprova.");
    } finally { setLoading(false); }
  }, [loadHistory]);

  const remove = async (id: string) => {
    await supabase.from("cibus_scans").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
    setHistory((h) => h.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-5 max-w-lg mx-auto">
      <div>
        <h2 className="text-2xl font-bold">Cibus</h2>
        <p className="text-sm text-muted-foreground">Scansiona il codice a barre di un alimento e scopri quanto è buono.</p>
      </div>

      {scanning ? (
        <div className="space-y-2">
          <BarcodeScanner onScanSuccess={lookup} />
          <Button variant="outline" className="w-full" onClick={() => setScanning(false)}>Annulla</Button>
        </div>
      ) : (
        <Button size="lg" className="w-full h-14 text-lg" onClick={() => setScanning(true)}>
          <ScanBarcode className="h-6 w-6 mr-2" /> Scansiona
        </Button>
      )}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) lookup(manual); }}>
        <Input inputMode="numeric" placeholder="Oppure scrivi il codice a barre" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ""))} />
        <Button type="submit" variant="secondary" aria-label="Cerca"><Search className="h-5 w-5" /></Button>
      </form>

      {loading && <div className="flex justify-center py-6"><Loader2 className="h-8 w-8 animate-spin" /></div>}
      {notFound && <p className="text-center text-muted-foreground">Prodotto non trovato. Riprova o controlla il codice.</p>}
      {product && <ProductCard product={product} />}

      {history.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Ultimi prodotti</h3>
          {history.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-xl bg-card border border-border p-2">
              <button className="flex flex-1 items-center gap-3 min-w-0 text-left" onClick={() => lookup(s.ean)}>
                {s.image_url ? <img src={s.image_url} alt="" loading="lazy" width={40} height={40} className="h-10 w-10 rounded-lg object-contain bg-background" /> : <div className="h-10 w-10 rounded-lg bg-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.brand}</p>
                </div>
                {s.score !== null && <span className={`text-xs font-bold rounded-full px-2 py-0.5 text-white ${scoreLabel(s.score).cls}`}>{s.score}</span>}
              </button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => remove(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
