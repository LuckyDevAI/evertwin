import { describe, expect, it } from "vitest";
import { zipSync, unzipSync } from "fflate";
import { currentPromoArchive } from "@/lib/promoArchive";
import { isAvailableForNewPurchase, subscriptionPlanLabel } from "@/lib/subscriptionRules";

describe("Piano ritirato e banner", () => {
  it("non offre nuovi acquisti del prodotto ritirato", () => {
    expect(isAvailableForNewPurchase("eterny_argent")).toBe(false);
    expect(isAvailableForNewPurchase("eterny_oro")).toBe(true);
  });
  it("mantiene l'identità storica ma non il nome ritirato nelle schermate", () => {
    expect(subscriptionPlanLabel("argento")).toBe("Piano precedente");
    expect(subscriptionPlanLabel("oro")).toBe("oro");
  });
  it("esclude le grafiche ritirate e i vecchi riepiloghi in tutte le cartelle", () => {
    const bytes = new Uint8Array([1,2,3]);
    const result = currentPromoArchive(zipSync({"it/silver.png":bytes,"fr/argent.png":bytes,"argento.png":bytes,
      "it/wide-2256x1179.png":bytes,"it/gold.png":bytes,"en/einsteinium.png":bytes}));
    expect(Object.keys(unzipSync(result))).toEqual(["it/gold.png","en/einsteinium.png"]);
  });
  it("non produce un archivio vuoto di offerte ritirate", () => {
    expect(() => currentPromoArchive(zipSync({"silver.png":new Uint8Array([1])}))).toThrow("Nessun banner attuale");
  });
});