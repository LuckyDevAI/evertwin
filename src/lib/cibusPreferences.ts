import type { CibusProduct } from "./cibus";

export const FOOD_PREFERENCES = [
  { id: "gluten", label: "Senza glutine" },
  { id: "lactose", label: "Senza lattosio" },
  { id: "palm", label: "Senza olio di palma" },
  { id: "vegetarian", label: "Vegetariana" },
  { id: "vegan", label: "Vegana" },
] as const;
export type FoodPreference = (typeof FOOD_PREFERENCES)[number]["id"];
export type FoodCheck = { id: FoodPreference; label: string; status: "match" | "conflict" | "unknown"; detail: string };

export function normalizeFoodPreferences(value: unknown): FoodPreference[] {
  if (!Array.isArray(value)) return [];
  return FOOD_PREFERENCES.filter((p) => value.includes(p.id)).map((p) => p.id);
}

/** Catalog evidence, not medical suitability. Missing evidence is never a positive result. */
export function checkFoodPreferences(product: CibusProduct, selected: FoodPreference[]): FoodCheck[] {
  const labels = product.labelTags ?? [];
  const allergens = product.allergens ?? [];
  const traces = product.traces ?? [];
  const analysis = product.ingredientAnalysis ?? [];
  const ingredients = (product.ingredients ?? "").toLowerCase();
  const has = (tags: string[], values: string[]) => tags.some((t) => values.includes(t.replace(/^[a-z]{2}:/, "")));
  return FOOD_PREFERENCES.filter((p) => selected.includes(p.id)).map(({ id, label }): FoodCheck => {
    if (id === "gluten") {
      if (has(allergens, ["gluten"]) || has(traces, ["gluten"])) return { id, label, status: "conflict", detail: "Glutine o possibili tracce dichiarati nel catalogo." };
      if (has(labels, ["gluten-free", "no-gluten"])) return { id, label, status: "match", detail: "Senza glutine dichiarato nel catalogo." };
    }
    if (id === "lactose") {
      // Milk proteins do not prove lactose: lactose-free dairy can still declare milk.
      if (/\b(lactose|lattosio)\b/.test(ingredients) && !/\b(senza lattosio|lactose[ -]free)\b/.test(ingredients)) return { id, label, status: "conflict", detail: "Lattosio presente negli ingredienti." };
      if (has(labels, ["lactose-free", "no-lactose"])) return { id, label, status: "match", detail: "Senza lattosio dichiarato nel catalogo." };
    }
    if (id === "palm") {
      if (has(analysis, ["palm-oil"]) || /\b(palm oil|olio (?:di )?palma|grasso (?:di )?palma|palmisto)\b/.test(ingredients)) return { id, label, status: "conflict", detail: "Olio di palma dichiarato negli ingredienti." };
      if (has(analysis, ["palm-oil-free"]) || has(labels, ["palm-oil-free", "no-palm-oil"])) return { id, label, status: "match", detail: "Senza olio di palma dichiarato nel catalogo." };
    }
    if (id === "vegetarian" || id === "vegan") {
      if (has(analysis, [`non-${id}`])) return { id, label, status: "conflict", detail: `Prodotto indicato come non ${id === "vegan" ? "vegano" : "vegetariano"}.` };
      if (has(analysis, [id, ...(id === "vegetarian" ? ["vegan"] : [])]) || has(labels, [id, ...(id === "vegetarian" ? ["vegan"] : [])])) return { id, label, status: "match", detail: `${id === "vegan" ? "Vegano" : "Vegetariano"} dichiarato nel catalogo.` };
    }
    return { id, label, status: "unknown", detail: "Dati insufficienti: verifica l’etichetta." };
  });
}