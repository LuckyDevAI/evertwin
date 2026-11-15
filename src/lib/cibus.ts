export interface CibusProduct {
  ean: string;
  name: string;
  brand: string;
  imageUrl: string | null;
  score: number;
  nutrition: number;
  additives: number;
  organic: number;
  nutriscore: string | null;
  additivesCount: number;
  isAlcohol: boolean;
  isWine: boolean;
  alcohol: string | null;
  categories: string;
  origin: string;
  ingredients?: string;
  allergens?: string[];
  traces?: string[];
  ingredientAnalysis?: string[];
  labelTags?: string[];
  categoryTags?: string[];
}

const NUTRI: Record<string, number> = { a: 100, b: 80, c: 55, d: 30, e: 10 };

// Parole intere: "vin" non deve matchare "vinaigrette", "sparkling" da solo non implica vino (acque/succhi frizzanti).
const WINE_RE = /\b(wines?|vinos?|vini|vins?|prosecco|champagne|spumante|sparkling-wines?)\b/;

/** Vero per vini, birre e altre bevande alcoliche (categorie o gradazione > 1,2%). */
export function detectAlcohol(categories: string[], alcohol100g: number | null) {
  const isWine = categories.some((c) => WINE_RE.test(c) && !/vinegar|aceto/.test(c));
  const isAlcohol = isWine || categories.some((c) => /alcoholic-beverages|beers|spirits|liqueurs/.test(c)) || (alcohol100g ?? 0) > 1.2;
  return { isWine, isAlcohol };
}

export async function fetchProduct(ean: string, signal?: AbortSignal): Promise<CibusProduct | null> {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=product_name,product_name_it,brands,image_front_small_url,image_url,nutriscore_grade,additives_tags,labels_tags,categories_tags,nutriments,origins,manufacturing_places,ingredients_text_it,ingredients_text,allergens_tags,traces_tags,ingredients_analysis_tags`,
    { signal: signal ?? AbortSignal.timeout(12000) },
  );
  if (!res.ok) throw new Error("Catalogo non disponibile");
  const j = await res.json();
  if (j.status !== 1 || !j.product) return null;
  const p = j.product;
  const grade = (p.nutriscore_grade || "").toLowerCase();
  const nutrition = NUTRI[grade] ?? 50;
  const addTags: string[] = p.additives_tags || [];
  const additives = Math.max(0, 100 - addTags.length * 15);
  const labels: string[] = p.labels_tags || [];
  const organic = labels.some((l) => /organic|bio/.test(l)) ? 100 : 0;
  const score = Math.round(nutrition * 0.6 + additives * 0.3 + organic * 0.1);
  const cats: string[] = p.categories_tags || [];
  const alc = typeof p.nutriments?.alcohol_100g === "number" ? p.nutriments.alcohol_100g : (typeof p.nutriments?.alcohol === "number" ? p.nutriments.alcohol : null);
  const { isWine, isAlcohol } = detectAlcohol(cats, alc);
  return {
    ean,
    name: p.product_name_it || p.product_name || "Prodotto senza nome",
    brand: (p.brands || "").split(",")[0] || "Marca sconosciuta",
    imageUrl: p.image_front_small_url || p.image_url || null,
    score,
    nutrition,
    additives,
    organic,
    nutriscore: NUTRI[grade] !== undefined ? grade.toUpperCase() : null,
    additivesCount: addTags.length,
    isAlcohol,
    isWine,
    alcohol: alc !== null ? `${alc}% vol` : null,
    categories: cats.slice(0, 12).map((c) => c.replace(/^\w+:/, "")).join(", "),
    origin: [p.origins, p.manufacturing_places].filter(Boolean).join(", "),
    ingredients: p.ingredients_text_it || p.ingredients_text || "",
    allergens: Array.isArray(p.allergens_tags) ? p.allergens_tags : [],
    traces: Array.isArray(p.traces_tags) ? p.traces_tags : [],
    ingredientAnalysis: Array.isArray(p.ingredients_analysis_tags) ? p.ingredients_analysis_tags : [],
    labelTags: labels,
    categoryTags: cats,
  };
}

export function scoreLabel(s: number) {
  if (s >= 75) return { text: "Eccellente", cls: "bg-[rgb(5,200,3)]" };
  if (s >= 50) return { text: "Buono", cls: "bg-[rgb(230,200,0)]" };
  if (s >= 25) return { text: "Mediocre", cls: "bg-[rgb(255,130,0)]" };
  return { text: "Da evitare", cls: "bg-[rgb(255,5,3)]" };
}

export function scoreColor(s: number) {
  if (s >= 75) return "rgb(5,200,3)";
  if (s >= 50) return "rgb(230,200,0)";
  if (s >= 25) return "rgb(255,130,0)";
  return "rgb(255,5,3)";
}

export function timeAgo(ts: number, now = Date.now()) {
  const m = Math.floor((now - ts) / 60000);
  if (m < 1) return "Adesso";
  if (m < 60) return `${m} min fa`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 ora fa" : `${h} ore fa`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Ieri";
  return `${d} giorni fa`;
}

export interface ProductHit { code: string; name: string; brand: string; imageUrl: string | null; }

/** Cerca prodotti per nome o categoria nel catalogo Open Food Facts (Italia), tramite il nostro server. */
export async function searchProducts(query: string, category?: string): Promise<ProductHit[]> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.functions.invoke("cibus-search", { body: { q: query.trim(), category: category || "" } });
  if (error || !Array.isArray(data?.hits)) throw new Error("Ricerca non disponibile");
  return data.hits as ProductHit[];
}

/** Nomi più usati nella lista, dal più frequente. */
export function frequentNames(names: string[], limit = 8): string[] {
  const m = new Map<string, { n: number; label: string }>();
  for (const raw of names) {
    const label = raw.trim(); if (!label) continue;
    const k = label.toLowerCase();
    const e = m.get(k); if (e) e.n++; else m.set(k, { n: 1, label });
  }
  return [...m.values()].sort((a, b) => b.n - a.n).slice(0, limit).map((e) => e.label);
}
