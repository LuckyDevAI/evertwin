import { useCallback, useEffect, useState } from "react";
import { ScanBarcode, Search, Loader2, Trash2, Leaf, FlaskConical, Apple, ShoppingCart, History, Check, Plus, Wine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BarcodeScanner } from "./BarcodeScanner";
import { fetchProduct, searchProducts, frequentNames, scoreLabel, scoreColor, timeAgo, type CibusProduct, type ProductHit } from "@/lib/cibus";

interface Scan { id: string; ean: string; name: string | null; brand: string | null; image_url: string | null; score: number | null; created_at: string; }
interface Grocery { id: string; name: string; is_bought: boolean; }
type Tab = "scan" | "history" | "list";

const CATEGORIES = [
  { tag: "pastas", label: "Pasta" },
  { tag: "dairies", label: "Latticini" },
  { tag: "breads", label: "Pane" },
  { tag: "fruits", label: "Frutta" },
  { tag: "vegetables", label: "Verdura" },
  { tag: "meats", label: "Carne" },
  { tag: "fishes", label: "Pesce" },
  { tag: "breakfasts", label: "Colazione" },
  { tag: "snacks", label: "Snack" },
  { tag: "beverages", label: "Bevande" },
  { tag: "wines", label: "Vini" },
  { tag: "frozen-foods", label: "Surgelati" },
];

function ScoreRing({ score }: { score: number }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="relative h-32 w-32 mx-auto">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={scoreColor(score)} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold">{score}</span>
        <span className="text-xs text-muted-foreground">/100</span>
      </div>
    </div>
  );
}

function Bar({ icon, label, weight, value, detail }: { icon: JSX.Element; label: string; weight: string; value: number; detail: string }) {
  return (
    <div className="space-y-1 py-2 border-t border-border">
      <div className="flex items-center gap-2">
        {icon}
        <span className="font-medium flex-1">{label} <span className="text-xs text-muted-foreground">({weight})</span></span>
        <span className="text-sm font-bold">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function ProductCard({ product, onAdd }: { product: CibusProduct; onAdd: () => void }) {
  const l = scoreLabel(product.score);
  return (
    <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
      <div className="flex gap-3 items-center">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="lazy" width={64} height={64} className="h-16 w-16 rounded-xl object-contain bg-background" />
        ) : <div className="h-16 w-16 rounded-xl bg-muted" />}
        <div className="min-w-0">
          <h3 className="font-bold text-lg leading-tight">{product.name}</h3>
          <p className="text-sm text-muted-foreground">{product.brand}</p>
        </div>
      </div>
      <ScoreRing score={product.score} />
      <p className="text-center font-bold text-lg" style={{ color: scoreColor(product.score) }}>{l.text}</p>
      <Bar icon={<Apple className="h-5 w-5" />} label="Nutrizione" weight="60%" value={product.nutrition} detail={product.nutriscore ? `Nutri-Score ${product.nutriscore}` : "Nutri-Score non disponibile"} />
      <Bar icon={<FlaskConical className="h-5 w-5" />} label="Additivi" weight="30%" value={product.additives} detail={`${product.additivesCount} additivi`} />
      <Bar icon={<Leaf className="h-5 w-5" />} label="Biologico" weight="10%" value={product.organic} detail={product.organic ? "Certificato bio" : "Non bio"} />
      <Button className="w-full h-12" variant="secondary" onClick={onAdd}><ShoppingCart className="h-5 w-5 mr-2" /> Aggiungi alla spesa</Button>
      <p className="text-[11px] text-muted-foreground">Dati: Open Food Facts. Solo informazioni sul prodotto, non consigli medici.</p>
    </div>
  );
}

interface Sheet { tipo: string; uvaggio: string; denominazione: string; regione: string; profilo: string; abbinamenti: string[]; temperatura: string; bicchiere: string; nota: string; }

function WineCard({ product, onAdd }: { product: CibusProduct; onAdd: () => void }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    setBusy(true); setErr(null); setSheet(null);
    supabase.functions.invoke("cibus-sommelier", {
      body: { name: product.name, brand: product.brand, categories: product.categories, alcohol: product.alcohol, origin: product.origin },
    }).then(async ({ data, error }) => {
      if (!alive) return;
      if (error) {
        let msg = "Sommelier non disponibile. Accedi e riprova.";
        try { const b = await (error as { context?: Response }).context?.json(); if (b?.error) msg = b.error; } catch { /* */ }
        setErr(msg);
      } else if (data?.sheet) setSheet(data.sheet);
      else setErr(data?.error || "Sommelier non disponibile.");
      setBusy(false);
    });
    return () => { alive = false; };
  }, [product.ean, product.name, product.brand, product.categories, product.alcohol, product.origin]);

  const row = (label: string, v?: string) => v ? (
    <div className="flex justify-between gap-3 py-2 border-t border-border text-sm">
      <span className="text-muted-foreground">{label}</span><span className="font-medium text-right">{v}</span>
    </div>
  ) : null;

  return (
    <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
      <div className="flex gap-3 items-center">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="lazy" width={64} height={64} className="h-16 w-16 rounded-xl object-contain bg-background" />
        ) : <div className="h-16 w-16 rounded-xl bg-muted flex items-center justify-center"><Wine className="h-7 w-7" /></div>}
        <div className="min-w-0">
          <h3 className="font-bold text-lg leading-tight">{product.name}</h3>
          <p className="text-sm text-muted-foreground">{product.brand}{product.alcohol ? ` · ${product.alcohol}` : ""}</p>
        </div>
      </div>
      <p className="flex items-center gap-2 font-bold"><Wine className="h-5 w-5 text-primary" /> Sommelier del gemello</p>
      {busy && <div className="flex justify-center py-4"><Loader2 className="h-7 w-7 animate-spin" /></div>}
      {err && <p className="text-sm text-destructive">{err}</p>}
      {sheet && (
        <div>
          {row("Tipo", sheet.tipo)}
          {row("Uvaggio", sheet.uvaggio)}
          {row("Denominazione", sheet.denominazione)}
          {row("Zona", sheet.regione)}
          {row("Servizio", sheet.temperatura)}
          {row("Bicchiere", sheet.bicchiere)}
          <div className="py-2 border-t border-border text-sm space-y-1">
            <p className="text-muted-foreground">Profilo</p><p>{sheet.profilo}</p>
          </div>
          {sheet.abbinamenti?.length > 0 && (
            <div className="py-2 border-t border-border text-sm space-y-2">
              <p className="text-muted-foreground">Abbinamenti</p>
              <div className="flex flex-wrap gap-2">{sheet.abbinamenti.map((a) => <span key={a} className="rounded-full bg-muted px-3 py-1 text-xs">{a}</span>)}</div>
            </div>
          )}
          {sheet.nota && <p className="text-xs text-muted-foreground pt-2">{sheet.nota}</p>}
        </div>
      )}
      <Button className="w-full h-12" variant="secondary" onClick={onAdd}><ShoppingCart className="h-5 w-5 mr-2" /> Aggiungi alla spesa</Button>
      <p className="text-[11px] text-muted-foreground">Le bevande alcoliche non hanno Nutri-Score. Scheda generata dal gemello digitale: verifica sempre l'etichetta. Bevi responsabilmente.</p>
    </div>
  );
}

export function Cibus() {
  const [tab, setTab] = useState<Tab>("scan");
  const [manual, setManual] = useState("");
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<CibusProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [history, setHistory] = useState<Scan[]>([]);
  const [list, setList] = useState<Grocery[]>([]);
  const [newItem, setNewItem] = useState("");
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [listScan, setListScan] = useState(false);
  const [frequent, setFrequent] = useState<string[]>([]);

  const loadHistory = useCallback(async () => {
    const { data } = await supabase.from("cibus_scans").select("id,ean,name,brand,image_url,score,created_at")
      .eq("is_deleted", false).order("created_at", { ascending: false }).limit(50);
    setHistory((data as Scan[]) || []);
  }, []);
  const loadList = useCallback(async () => {
    const { data } = await supabase.from("grocery_items").select("id,name,is_bought")
      .eq("is_deleted", false).order("created_at", { ascending: false });
    setList((data as Grocery[]) || []);
  }, []);
  const loadFrequent = useCallback(async () => {
    const { data } = await supabase.from("grocery_items").select("name").order("created_at", { ascending: false }).limit(500);
    setFrequent(frequentNames(((data as { name: string }[]) || []).map((d) => d.name)));
  }, []);

  useEffect(() => { loadHistory(); loadList(); loadFrequent(); }, [loadHistory, loadList, loadFrequent]);

  const lookup = useCallback(async (ean: string) => {
    setTab("scan");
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

  const addToList = async (name: string) => {
    const n = name.trim(); if (!n) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Accedi per salvare la spesa."); return; }
    const { error } = await supabase.from("grocery_items").insert({ user_id: user.id, name: n });
    if (error) { toast.error("Impossibile aggiungere."); return; }
    toast.success(`"${n}" aggiunto alla spesa`);
    loadList(); loadFrequent();
  };

  const addScanned = useCallback(async (ean: string) => {
    try {
      const p = await fetchProduct(ean);
      if (!p) { toast.error("Prodotto non trovato."); return; }
      addToList(`${p.name}${p.brand ? ` (${p.brand})` : ""}`);
    } catch { toast.error("Errore di rete, riprova."); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab !== "list" || (newItem.trim().length < 2 && !category)) { setHits([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try { const r = await searchProducts(newItem.length >= 2 ? newItem : "", category || undefined); if (!ctrl.signal.aborted) setHits(r); }
      catch { /* annullata */ }
      finally { if (!ctrl.signal.aborted) setSearching(false); }
    }, 400);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [newItem, category, tab]);

  const toggle = async (g: Grocery) => {
    setList((l) => l.map((x) => x.id === g.id ? { ...x, is_bought: !x.is_bought } : x));
    await supabase.from("grocery_items").update({ is_bought: !g.is_bought }).eq("id", g.id);
  };
  const removeItem = async (id: string) => {
    setList((l) => l.filter((x) => x.id !== id));
    await supabase.from("grocery_items").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
  };
  const removeScan = async (id: string) => {
    setHistory((h) => h.filter((x) => x.id !== id));
    await supabase.from("cibus_scans").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
  };

  const tabs: { id: Tab; label: string; icon: JSX.Element }[] = [
    { id: "scan", label: "Scanner", icon: <ScanBarcode className="h-5 w-5" /> },
    { id: "history", label: "Cronologia", icon: <History className="h-5 w-5" /> },
    { id: "list", label: "Spesa", icon: <ShoppingCart className="h-5 w-5" /> },
  ];

  return (
    <div className="space-y-5 max-w-lg mx-auto">
      <div>
        <h2 className="text-2xl font-bold">Spesa Smart</h2>
        <p className="text-sm text-muted-foreground">Scansiona il codice a barre di un alimento e scopri quanto è buono.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {tabs.map((t) => (
          <Button key={t.id} variant={tab === t.id ? "default" : "outline"} className="h-12 flex-col gap-0 text-xs" onClick={() => setTab(t.id)}>
            {t.icon}{t.label}
          </Button>
        ))}
      </div>

      {tab === "scan" && (
        <>
          <BarcodeScanner onScanSuccess={lookup} />
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) lookup(manual); }}>
            <Input inputMode="numeric" placeholder="Oppure scrivi il codice a barre" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ""))} />
            <Button type="submit" variant="secondary" aria-label="Cerca"><Search className="h-5 w-5" /></Button>
          </form>
          {loading && <div className="flex justify-center py-6"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {notFound && <p className="text-center text-muted-foreground">Prodotto non trovato. Riprova o controlla il codice.</p>}
          {product && (product.isAlcohol
            ? <WineCard product={product} onAdd={() => addToList(`${product.name}${product.brand ? ` (${product.brand})` : ""}`)} />
            : <ProductCard product={product} onAdd={() => addToList(`${product.name}${product.brand ? ` (${product.brand})` : ""}`)} />)}
        </>
      )}

      {tab === "history" && (
        <div className="space-y-2">
          {history.length === 0 && <p className="text-center text-muted-foreground py-6">Nessuna scansione ancora.</p>}
          {history.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-xl bg-card border border-border p-2">
              <button className="flex flex-1 items-center gap-3 min-w-0 text-left" onClick={() => lookup(s.ean)}>
                {s.image_url ? <img src={s.image_url} alt="" loading="lazy" width={40} height={40} className="h-10 w-10 rounded-lg object-contain bg-background" /> : <div className="h-10 w-10 rounded-lg bg-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.brand} · {timeAgo(new Date(s.created_at).getTime())}</p>
                </div>
                {s.score !== null && <span className="text-xs font-bold rounded-full px-2 py-0.5 text-background" style={{ background: scoreColor(s.score) }}>{s.score}</span>}
              </button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => removeScan(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}

      {tab === "list" && (
        <div className="space-y-2">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addToList(newItem); setNewItem(""); setHits([]); }}>
            <Input placeholder="Cerca un prodotto (es. pasta barilla)" value={newItem} onChange={(e) => setNewItem(e.target.value)} />
            <Button type="submit" variant="secondary" aria-label="Aggiungi"><Plus className="h-5 w-5" /></Button>
            <Button type="button" variant={listScan ? "default" : "outline"} aria-label="Scansiona e aggiungi" onClick={() => setListScan((s) => !s)}><ScanBarcode className="h-5 w-5" /></Button>
          </form>
          {listScan && <BarcodeScanner onScanSuccess={addScanned} />}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.tag} type="button" onClick={() => setCategory((x) => x === c.tag ? null : c.tag)}
                className={`rounded-full px-3 py-1.5 text-xs border ${category === c.tag ? "bg-primary text-primary-foreground border-primary" : "border-border bg-card"}`}>{c.label}</button>
            ))}
          </div>
          {frequent.length > 0 && !newItem && !category && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Compri spesso</p>
              <div className="flex flex-wrap gap-2">
                {frequent.map((f) => <button key={f} type="button" onClick={() => addToList(f)} className="rounded-full bg-muted px-3 py-1.5 text-xs">+ {f}</button>)}
              </div>
            </div>
          )}
          {searching && <div className="flex justify-center py-3"><Loader2 className="h-6 w-6 animate-spin" /></div>}
          {hits.length > 0 && (
            <div className="space-y-1 rounded-xl border border-border bg-card p-2 max-h-80 overflow-y-auto">
              {hits.map((h) => {
                const label = `${h.name}${h.brand ? ` (${h.brand})` : ""}`;
                return (
                  <button key={h.code} type="button" className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-muted"
                    onClick={() => addToList(label)}>
                    {h.imageUrl ? <img src={h.imageUrl} alt="" loading="lazy" width={40} height={40} className="h-10 w-10 rounded-lg object-contain bg-background" /> : <div className="h-10 w-10 rounded-lg bg-muted" />}
                    <span className="flex-1 min-w-0"><span className="block truncate text-sm font-medium">{h.name}</span><span className="block truncate text-xs text-muted-foreground">{h.brand}</span></span>
                    <Plus className="h-5 w-5 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
          {list.length === 0 && <p className="text-center text-muted-foreground py-6">La lista della spesa è vuota.</p>}
          {list.filter((g) => !g.is_bought).map((g) => (
            <div key={g.id} className="flex items-center gap-2 rounded-xl bg-card border border-border p-3">
              <span className="flex-1 min-w-0 truncate">{g.name}</span>
              <Button size="sm" className="h-9 gap-1" onClick={() => toggle(g)}>
                <Check className="h-4 w-4" /> Acquistato
              </Button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => removeItem(g.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          {list.some((g) => g.is_bought) && (
            <p className="pt-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Acquistati ({list.filter((g) => g.is_bought).length})
            </p>
          )}
          {list.filter((g) => g.is_bought).map((g) => (
            <div key={g.id} className="flex items-center gap-2 rounded-xl bg-muted/30 border border-border p-3">
              <span className="flex-1 min-w-0 truncate text-muted-foreground">{g.name}</span>
              <Button size="sm" variant="outline" className="h-9 gap-1" onClick={() => toggle(g)}>
                <Plus className="h-4 w-4" /> Da comprare
              </Button>
              <Button size="icon" variant="ghost" aria-label="Elimina" onClick={() => removeItem(g.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
