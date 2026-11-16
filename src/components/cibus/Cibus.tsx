import { useCallback, useEffect, useRef, useState } from "react";
import { ScanBarcode, Search, Loader2, Trash2, Leaf, FlaskConical, Apple, ShoppingCart, History, Check, Plus, Wine, WifiOff, HardDrive, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { BarcodeScanner } from "./BarcodeScanner";
import { fetchProduct, searchProducts, frequentNames, scoreLabel, scoreColor, timeAgo, type CibusProduct, type ProductHit } from "@/lib/cibus";
import { cacheFoods, cacheFoodImage, clearCachedFoods, filterCachedFoods, readCachedFoods, type CachedFood } from "@/lib/cibusCache";
import { readLocal, writeLocal } from "@/lib/userPreferences";
import { useCibusPreferences } from "@/hooks/useCibusPreferences";
import type { FoodPreference } from "@/lib/cibusPreferences";
import { FoodPreferenceChecks } from "./FoodPreferenceChecks";
import { FoodPreferencesPanel } from "./FoodPreferencesPanel";

interface Scan { id: string; ean: string; name: string | null; brand: string | null; image_url: string | null; score: number | null; created_at: string; }
interface Grocery { id: string; name: string; is_bought: boolean; }
type Tab = "scan" | "search" | "history" | "list" | "preferences";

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

function ProductCard({ product, onAdd, selected, online }: { product: CibusProduct; onAdd: () => void; selected: FoodPreference[]; online: boolean }) {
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
      <FoodPreferenceChecks product={product} selected={selected} />
      <Button className="w-full h-12" variant="secondary" disabled={!online} onClick={onAdd}><ShoppingCart className="h-5 w-5 mr-2" /> Aggiungi alla spesa</Button>
      <p className="text-[11px] text-muted-foreground">Dati: Open Food Facts. Solo informazioni sul prodotto, non consigli medici.</p>
    </div>
  );
}

interface Sheet { tipo: string; uvaggio: string; denominazione: string; regione: string; profilo: string; abbinamenti: string[]; temperatura: string; bicchiere: string; nota: string; }

function WineCard({ product, onAdd, selected, online }: { product: CibusProduct; onAdd: () => void; selected: FoodPreference[]; online: boolean }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let alive = true;
    setBusy(true); setErr(null); setSheet(null);
    if (!online) { setBusy(false); setErr("Il sommelier richiede una connessione internet."); return; }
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
  }, [product.ean, product.name, product.brand, product.categories, product.alcohol, product.origin, online]);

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
      <FoodPreferenceChecks product={product} selected={selected} />
      <Button className="w-full h-12" variant="secondary" disabled={!online} onClick={onAdd}><ShoppingCart className="h-5 w-5 mr-2" /> Aggiungi alla spesa</Button>
      <p className="text-[11px] text-muted-foreground">Le bevande alcoliche non hanno Nutri-Score. Scheda generata dal gemello digitale: verifica sempre l'etichetta. Bevi responsabilmente.</p>
    </div>
  );
}

export function Cibus() {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUserId(session?.user.id ?? null);
    });
    supabase.auth.getSession().then(({ data }) => { if (active) setUserId(data.session?.user.id ?? null); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  if (!userId) return <div className="py-6 text-center text-muted-foreground">Accedi per aprire Spesa Smart.</div>;
  return <CibusContent key={userId} userId={userId} />;
}

function CibusContent({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>("scan");
  const [manual, setManual] = useState("");
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<CibusProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [history, setHistory] = useState<Scan[]>(() => readLocal(`cibus-history:${userId}`, []));
  const [list, setList] = useState<Grocery[]>(() => readLocal(`cibus-list:${userId}`, []));
  const [newItem, setNewItem] = useState("");
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [listScan, setListScan] = useState(false);
  const [frequent, setFrequent] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [cached, setCached] = useState<CachedFood[]>([]);
  const [cacheError, setCacheError] = useState(false);
  const [cachedOnly, setCachedOnly] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [productSource, setProductSource] = useState<string | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const lookupRequest = useRef<AbortController | null>(null);
  const prefs = useCibusPreferences(userId, online);
  const localOnly = cachedOnly || !online;

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); lookupRequest.current?.abort(); };
  }, []);
  const refreshCache = useCallback(async () => {
    try { setCached(await readCachedFoods(userId)); setCacheError(false); }
    catch { setCacheError(true); }
  }, [userId]);
  useEffect(() => { void refreshCache(); }, [refreshCache]);
  useEffect(() => {
    const urls: Record<string, string> = {};
    cached.forEach((row) => { if (row.image) urls[row.hit.code] = URL.createObjectURL(row.image); });
    setImages(urls);
    return () => { Object.values(urls).forEach((url) => URL.revokeObjectURL(url)); };
  }, [cached]);

  const storeFoods = useCallback(async (results: ProductHit[], full?: CibusProduct) => {
    try {
      await cacheFoods(userId, results, full);
      await refreshCache();
      if (full?.imageUrl) { await cacheFoodImage(userId, full.ean, full.imageUrl); await refreshCache(); }
    } catch { setCacheError(true); }
  }, [userId, refreshCache]);

  const loadHistory = useCallback(async () => {
    if (!navigator.onLine) return;
    const { data, error } = await supabase.from("cibus_scans").select("id,ean,name,brand,image_url,score,created_at")
      .eq("user_id", userId).eq("is_deleted", false).order("created_at", { ascending: false }).limit(50);
    if (!error && data) { setHistory(data as Scan[]); writeLocal(`cibus-history:${userId}`, data); }
  }, [userId]);
  const loadList = useCallback(async () => {
    if (!navigator.onLine) return;
    const { data, error } = await supabase.from("grocery_items").select("id,name,is_bought")
      .eq("user_id", userId).eq("is_deleted", false).order("created_at", { ascending: false });
    if (!error && data) { setList(data as Grocery[]); writeLocal(`cibus-list:${userId}`, data); }
  }, [userId]);
  const loadFrequent = useCallback(async () => {
    if (!navigator.onLine) return;
    const { data } = await supabase.from("grocery_items").select("name").eq("user_id", userId).order("created_at", { ascending: false }).limit(500);
    setFrequent(frequentNames(((data as { name: string }[]) || []).map((d) => d.name)));
  }, [userId]);

  useEffect(() => { if (online) { loadHistory(); loadList(); loadFrequent(); } }, [loadHistory, loadList, loadFrequent, online]);

  const lookup = useCallback(async (ean: string) => {
    lookupRequest.current?.abort();
    const ctrl = new AbortController();
    lookupRequest.current = ctrl;
    setTab("scan");
    setLoading(true); setNotFound(false); setProduct(null); setProductSource(null);
    const saved = cached.find((entry) => entry.hit.code === ean.trim());
    const showSaved = () => {
      if (!saved?.product) return false;
      setProduct(saved.product);
      setProductSource(`Scheda salvata · ${new Date(saved.productSavedAt ?? saved.savedAt).toLocaleDateString("it-IT")}`);
      return true;
    };
    if (!online) {
      if (!showSaved()) { setProductSource(saved ? "Scheda completa non salvata: collegati a internet per aprirla." : "Questo prodotto non è salvato sul dispositivo. Collegati a internet per cercarlo."); }
      setLoading(false); return;
    }
    try {
      const timer = setTimeout(() => ctrl.abort(), 12000);
      let p: CibusProduct | null;
      try { p = await fetchProduct(ean.trim(), ctrl.signal); } finally { clearTimeout(timer); }
      if (lookupRequest.current !== ctrl) return;
      if (!p) { setNotFound(true); return; }
      setProduct(p);
      void storeFoods([{ code: p.ean, name: p.name, brand: p.brand, imageUrl: p.imageUrl }], p);
      void supabase.from("cibus_scans").insert({ user_id: userId, ean: p.ean, name: p.name, brand: p.brand, image_url: p.imageUrl, score: p.score }).then(() => loadHistory());
    } catch {
      if (lookupRequest.current !== ctrl) return;
      if (!showSaved()) toast.error("Catalogo non disponibile. Riprova quando sei connesso.");
    } finally { if (lookupRequest.current === ctrl) setLoading(false); }
  }, [loadHistory, online, cached, storeFoods, userId]);

  const addToList = async (name: string) => {
    if (!navigator.onLine) { toast.error("Collegati a internet per modificare la spesa."); return; }
    const n = name.trim(); if (!n) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast.error("Accedi per salvare la spesa."); return; }
    const { error } = await supabase.from("grocery_items").insert({ user_id: user.id, name: n });
    if (error) { toast.error("Impossibile aggiungere."); return; }
    toast.success(`"${n}" aggiunto alla spesa`);
    loadList(); loadFrequent();
  };

  const addScanned = useCallback(async (ean: string) => {
    if (!navigator.onLine) { toast.error("Collegati a internet per aggiungere alla spesa."); return; }
    try {
      const p = await fetchProduct(ean);
      if (!p) { toast.error("Prodotto non trovato."); return; }
      void storeFoods([{ code: p.ean, name: p.name, brand: p.brand, imageUrl: p.imageUrl }], p);
      addToList(`${p.name}${p.brand ? ` (${p.brand})` : ""}`);
    } catch { toast.error("Errore di rete, riprova."); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const term = tab === "search" ? query.trim() : newItem.trim();
    if ((tab !== "list" && tab !== "search") || (term.length < 2 && !category)) { setHits([]); setSearching(false); setSearchError(null); return; }
    if (localOnly) {
      setHits(filterCachedFoods(cached, term, category || undefined).map((entry) => entry.hit));
      setSearching(false); setSearchError(null); return;
    }
    const ctrl = new AbortController();
    setSearching(true); setHits([]); setSearchError(null);
    const t = setTimeout(async () => {
      try {
        const results = await searchProducts(term.length >= 2 ? term : "", category || undefined);
        if (!ctrl.signal.aborted) { setHits(results); void storeFoods(results); }
      } catch {
        if (!ctrl.signal.aborted) { setHits(filterCachedFoods(cached, term, category || undefined).map((entry) => entry.hit)); setSearchError("Catalogo non disponibile. Mostriamo i prodotti già salvati."); }
      }
      finally { if (!ctrl.signal.aborted) setSearching(false); }
    }, 400);
    return () => { clearTimeout(t); ctrl.abort(); };
    // Cache updates must not trigger the same cloud query again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newItem, query, category, tab, localOnly]);

  useEffect(() => {
    if (!localOnly || (tab !== "search" && tab !== "list")) return;
    const term = (tab === "search" ? query : newItem).trim();
    if (term.length >= 2 || category) setHits(filterCachedFoods(cached, term, category || undefined).map((entry) => entry.hit));
  }, [cached, localOnly, tab, query, newItem, category]);

  const toggle = async (g: Grocery) => {
    if (!navigator.onLine) return;
    setList((l) => l.map((x) => x.id === g.id ? { ...x, is_bought: !x.is_bought } : x));
    const { error } = await supabase.from("grocery_items").update({ is_bought: !g.is_bought }).eq("id", g.id);
    if (error) toast.error("Modifica non salvata. Riprova.");
    await loadList();
  };
  const removeItem = async (id: string) => {
    if (!navigator.onLine) return;
    setList((l) => l.filter((x) => x.id !== id));
    const { error } = await supabase.from("grocery_items").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error("Prodotto non eliminato. Riprova.");
    await loadList();
  };
  const removeScan = async (id: string) => {
    if (!navigator.onLine) return;
    setHistory((h) => h.filter((x) => x.id !== id));
    const { error } = await supabase.from("cibus_scans").update({ is_deleted: true, deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error("Scansione non eliminata. Riprova.");
    await loadHistory();
  };

  const tabs: { id: Tab; label: string; icon: JSX.Element }[] = [
    { id: "scan", label: "Scanner", icon: <ScanBarcode className="h-5 w-5" /> },
    { id: "search", label: "Cerca", icon: <Search className="h-5 w-5" /> },
    { id: "history", label: "Cronologia", icon: <History className="h-5 w-5" /> },
    { id: "list", label: "Spesa", icon: <ShoppingCart className="h-5 w-5" /> },
    { id: "preferences", label: "Preferenze", icon: <SlidersHorizontal className="h-5 w-5" /> },
  ];

  const visibleProduct = product ? { ...product, imageUrl: images[product.ean] ?? (online ? product.imageUrl : null) } : null;
  const renderHits = (add: boolean) => <>
    {searching && <div className="flex justify-center py-3" role="status" aria-label="Ricerca in corso"><Loader2 className="h-6 w-6 animate-spin" /></div>}
    {searchError && <p className="text-sm text-muted-foreground" role="status">{searchError}</p>}
    {!searching && !hits.length && ((tab === "search" ? query : newItem).trim().length >= 2 || category) && <p className="text-sm text-muted-foreground py-3">{localOnly ? "Nessun prodotto salvato corrisponde alla ricerca." : "Nessun prodotto trovato."}</p>}
    <div className="divide-y divide-border">
      {hits.map((hit) => <div key={hit.code} className="flex items-center gap-1 py-1">
        <Button type="button" variant="ghost" className="h-auto min-h-16 min-w-0 flex-1 justify-start px-2 text-left whitespace-normal" onClick={() => lookup(hit.code)}>
          {(images[hit.code] || (online && hit.imageUrl)) ? <img src={images[hit.code] || hit.imageUrl || ""} alt="" loading="lazy" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-contain bg-background" /> : <Apple className="h-8 w-8 shrink-0 text-muted-foreground" />}
          <span className="flex-1 min-w-0"><span className="block break-words text-sm font-medium">{hit.name}</span><span className="block break-words text-xs text-muted-foreground">{hit.brand}</span></span>
        </Button>
        {add && <Button size="icon" variant="secondary" disabled={!online} aria-label={`Aggiungi ${hit.name} alla spesa`} onClick={() => addToList(`${hit.name}${hit.brand ? ` (${hit.brand})` : ""}`)}><Plus /></Button>}
      </div>)}
    </div>
  </>;

  const categoryFilters = <div className="flex flex-wrap gap-2" aria-label="Categorie prodotti">{CATEGORIES.map((c) => <Button key={c.tag} type="button" variant={category === c.tag ? "default" : "outline"} size="sm" className="min-h-11" aria-pressed={category === c.tag} onClick={() => setCategory((x) => x === c.tag ? null : c.tag)}>{c.label}</Button>)}</div>;

  return (
    <div className="space-y-3 max-w-lg mx-auto">
      <div>
        <h2 className="text-2xl font-bold">Spesa Smart</h2>
      </div>

      {!online && <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><WifiOff className="h-5 w-5 shrink-0" />Senza internet · prodotti salvati disponibili, spesa in sola lettura</p>}
      {cacheError && <p className="text-sm text-destructive" role="status">Archivio sul dispositivo non disponibile. I nuovi prodotti potrebbero non essere salvati.</p>}

      <div className="grid grid-cols-5 gap-1">
        {tabs.map((t) => (
          <Button key={t.id} aria-pressed={tab === t.id} variant={tab === t.id ? "default" : "outline"} className="h-12 min-w-0 px-1 flex-col gap-0 text-xs" onClick={() => { setTab(t.id); setCategory(null); setHits([]); }}>
            {t.icon}{t.label}
          </Button>
        ))}
      </div>

      {tab === "preferences" && <FoodPreferencesPanel selected={prefs.selected} onChange={prefs.change} ready={prefs.ready} pending={prefs.pending} />}

      {tab === "search" && <section aria-label="Ricerca prodotti" className="space-y-3">
        <div className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none" /><Input className="pl-10 h-12" aria-label="Cerca per nome o marca" placeholder="Nome o marca, es. pasta Barilla" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant={!localOnly ? "default" : "outline"} disabled={!online} aria-pressed={!localOnly} onClick={() => setCachedOnly(false)}>Catalogo</Button>
          <Button variant={localOnly ? "default" : "outline"} aria-pressed={localOnly} onClick={() => setCachedOnly(true)}><HardDrive />Salvati ({cached.length})</Button>
        </div>
        {categoryFilters}
        {!query && !category && localOnly && <div className="divide-y divide-border">{cached.map((entry) => <Button key={entry.hit.code} variant="ghost" className="flex w-full h-auto min-h-14 whitespace-normal justify-start text-left" onClick={() => lookup(entry.hit.code)}><Apple className="shrink-0" /><span className="min-w-0 break-words">{entry.hit.name}<span className="block text-xs text-muted-foreground">{entry.hit.brand} · {entry.product ? "Scheda completa" : "Solo nome e marca"}</span></span></Button>)}{!cached.length && <p className="text-sm text-muted-foreground py-4">Nessun prodotto ancora salvato su questo dispositivo.</p>}</div>}
        {renderHits(false)}
      </section>}

      {tab === "scan" && (
        <section aria-label="Scanner prodotti" className="grid h-[min(70dvh,48rem)] grid-rows-[minmax(0,3fr)_minmax(0,7fr)] overflow-hidden">
          <div className="min-h-0 pb-2">
            <BarcodeScanner compact onScanSuccess={lookup} />
          </div>
          <section aria-label="Risultato scansione" className="min-h-0 overflow-y-auto overscroll-contain scrollbar-hide space-y-3" key={visibleProduct?.ean ?? "empty"}>
          {loading && <div className="flex justify-center py-6" role="status" aria-label="Ricerca prodotto in corso"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {notFound && <p className="text-center text-muted-foreground">Prodotto non trovato. Riprova o controlla il codice.</p>}
          {productSource && <p className="flex items-start gap-2 text-sm text-muted-foreground" role="status"><HardDrive className="h-5 w-5 shrink-0" />{productSource}</p>}
          {visibleProduct && (visibleProduct.isAlcohol
            ? <WineCard product={visibleProduct} selected={prefs.selected} online={online} onAdd={() => addToList(`${visibleProduct.name}${visibleProduct.brand ? ` (${visibleProduct.brand})` : ""}`)} />
            : <ProductCard product={visibleProduct} selected={prefs.selected} online={online} onAdd={() => addToList(`${visibleProduct.name}${visibleProduct.brand ? ` (${visibleProduct.brand})` : ""}`)} />)}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) lookup(manual); }}>
            <Input className="min-w-0 h-11" aria-label="Codice a barre" inputMode="numeric" placeholder="Scrivi il codice a barre" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ""))} />
            <Button type="submit" variant="secondary" className="h-11" aria-label="Cerca codice a barre"><Search className="h-5 w-5" /></Button>
          </form>
          </section>
        </section>
      )}

      {tab === "history" && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <Button variant="outline" className="h-11" onClick={() => { setCachedOnly(true); setQuery(""); setTab("search"); }}><HardDrive />Prodotti salvati ({cached.length})</Button>
            <Button size="icon" variant="ghost" disabled={!cached.length} aria-label="Svuota prodotti salvati" title="Svuota prodotti salvati" onClick={async () => {
              try { await clearCachedFoods(userId); await refreshCache(); toast.success("Prodotti rimossi dal dispositivo. Cronologia e spesa conservate."); }
              catch { toast.error("Impossibile svuotare l’archivio."); }
            }}><Trash2 /></Button>
          </div>
          {history.length === 0 && <p className="text-center text-muted-foreground py-6">Nessuna scansione ancora.</p>}
          {history.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-xl bg-card border border-border p-2">
              <Button variant="ghost" className="h-auto flex flex-1 items-center gap-3 min-w-0 text-left justify-start p-0" onClick={() => lookup(s.ean)}>
                {(images[s.ean] || (online && s.image_url)) ? <img src={images[s.ean] || s.image_url || ""} alt="" loading="lazy" width={40} height={40} className="h-10 w-10 rounded-lg object-contain bg-background" /> : <div className="h-10 w-10 rounded-lg bg-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.brand} · {timeAgo(new Date(s.created_at).getTime())}</p>
                </div>
                {s.score !== null && <span className="text-xs font-bold rounded-full px-2 py-0.5 text-background" style={{ background: scoreColor(s.score) }}>{s.score}</span>}
              </Button>
              <Button size="icon" variant="ghost" disabled={!online} aria-label="Elimina" onClick={() => removeScan(s.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}

      {tab === "list" && (
        <div className="space-y-2">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addToList(newItem); setNewItem(""); setHits([]); }}>
            <Input className="min-w-0" aria-label="Prodotto da aggiungere alla spesa" placeholder="Cerca un prodotto (es. pasta barilla)" value={newItem} onChange={(e) => setNewItem(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={!online || !newItem.trim()} aria-label="Aggiungi"><Plus className="h-5 w-5" /></Button>
            <Button type="button" disabled={!online} variant={listScan ? "default" : "outline"} aria-label="Scansiona e aggiungi" onClick={() => setListScan((s) => !s)}><ScanBarcode className="h-5 w-5" /></Button>
          </form>
          {listScan && <BarcodeScanner onScanSuccess={addScanned} />}
          {categoryFilters}
          {frequent.length > 0 && !newItem && !category && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Compri spesso</p>
              <div className="flex flex-wrap gap-2">
                {frequent.map((f) => <Button key={f} type="button" variant="secondary" size="sm" disabled={!online} onClick={() => addToList(f)}><Plus />{f}</Button>)}
              </div>
            </div>
          )}
          {renderHits(true)}
          {list.length === 0 && <p className="text-center text-muted-foreground py-6">La lista della spesa è vuota.</p>}
          {list.filter((g) => !g.is_bought).map((g) => (
            <div key={g.id} className="flex items-center gap-2 rounded-xl bg-card border border-border p-3">
              <span className="flex-1 min-w-0 truncate">{g.name}</span>
              <Button size="sm" disabled={!online} className="h-9 gap-1" onClick={() => toggle(g)}>
                <Check className="h-4 w-4" /> Acquistato
              </Button>
              <Button size="icon" variant="ghost" disabled={!online} aria-label="Elimina" onClick={() => removeItem(g.id)}><Trash2 className="h-4 w-4" /></Button>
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
              <Button size="sm" disabled={!online} variant="outline" className="h-9 gap-1" onClick={() => toggle(g)}>
                <Plus className="h-4 w-4" /> Da comprare
              </Button>
              <Button size="icon" variant="ghost" disabled={!online} aria-label="Elimina" onClick={() => removeItem(g.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
