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
}

const NUTRI: Record<string, number> = { a: 100, b: 80, c: 55, d: 30, e: 10 };

export async function fetchProduct(ean: string): Promise<CibusProduct | null> {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(ean)}.json?fields=product_name,product_name_it,brands,image_front_small_url,image_url,nutriscore_grade,additives_tags,labels_tags`,
  );
  if (!res.ok) return null;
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
  };
}

export function scoreLabel(s: number) {
  if (s >= 75) return { text: "Eccellente", cls: "bg-[rgb(5,200,3)]" };
  if (s >= 50) return { text: "Buono", cls: "bg-[rgb(230,200,0)]" };
  if (s >= 25) return { text: "Mediocre", cls: "bg-[rgb(255,130,0)]" };
  return { text: "Da evitare", cls: "bg-[rgb(255,5,3)]" };
}
