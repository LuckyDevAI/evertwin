import { describe, expect, it } from "vitest";
import { checkFoodPreferences, normalizeFoodPreferences } from "@/lib/cibusPreferences";
import type { CibusProduct } from "@/lib/cibus";

const product: CibusProduct = { ean: "123", name: "Pasta", brand: "Marca", imageUrl: null, score: 50, nutrition: 50, additives: 100, organic: 0, nutriscore: null, additivesCount: 0, isAlcohol: false, isWine: false, alcohol: null, categories: "", origin: "" };
const status = (data: Partial<CibusProduct>, id: "gluten" | "lactose" | "palm" | "vegetarian" | "vegan") => checkFoodPreferences({ ...product, ...data }, [id])[0]?.status;

describe("Spesa Smart: preferenze basate sul catalogo", () => {
  it("mantiene solo le preferenze alimentari consentite, senza duplicati", () => {
    expect(normalizeFoodPreferences(["gluten", "lactose", "palm", "vegetarian", "vegan", "gluten", "diagnosis"])).toEqual(["gluten", "lactose", "palm", "vegetarian", "vegan"]);
  });
  it("non considera la mancanza di dati una conferma di compatibilità", () => {
    expect(checkFoodPreferences(product, ["gluten", "lactose", "palm", "vegetarian", "vegan"]).map((x) => x.status)).toEqual(["unknown", "unknown", "unknown", "unknown", "unknown"]);
  });
  it("avvisa sul glutine dichiarato", () => { expect(status({ allergens: ["en:gluten"] }, "gluten")).toBe("conflict"); });
  it("avvisa anche sulle tracce di glutine, con priorità sulla dichiarazione senza glutine", () => { expect(status({ traces: ["en:gluten"], labelTags: ["en:gluten-free"] }, "gluten")).toBe("conflict"); });
  it("riconosce una dichiarazione senza glutine", () => { expect(status({ labelTags: ["en:gluten-free"] }, "gluten")).toBe("match"); });
  it("il latte dichiarato non dimostra la presenza di lattosio", () => { expect(status({ allergens: ["en:milk"], labelTags: ["en:lactose-free"] }, "lactose")).toBe("match"); expect(status({ allergens: ["en:milk"] }, "lactose")).toBe("unknown"); });
  it("segnala lattosio negli ingredienti", () => { expect(status({ ingredients: "latte, zucchero, lattosio" }, "lactose")).toBe("conflict"); });
  it("segnala olio di palma", () => { expect(status({ ingredients: "farina, olio di palma" }, "palm")).toBe("conflict"); });
  it("riconosce analisi senza olio di palma", () => { expect(status({ ingredientAnalysis: ["en:palm-oil-free"] }, "palm")).toBe("match"); });
  it("rispetta le analisi vegetariana e vegana", () => { expect(status({ ingredientAnalysis: ["en:non-vegetarian"] }, "vegetarian")).toBe("conflict"); expect(status({ ingredientAnalysis: ["en:non-vegan"] }, "vegan")).toBe("conflict"); expect(status({ ingredientAnalysis: ["en:vegan"] }, "vegetarian")).toBe("match"); });
  it("non equipara vegetariano a vegano", () => { expect(status({ ingredientAnalysis: ["en:vegetarian"] }, "vegan")).toBe("unknown"); });
});