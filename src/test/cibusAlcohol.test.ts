import { describe, it, expect } from "vitest";
import { detectAlcohol } from "@/lib/cibus";

describe("Cibus: riconoscimento vini e alcolici", () => {
  it("riconosce un vino dalle categorie", () => {
    expect(detectAlcohol(["en:beverages", "en:alcoholic-beverages", "en:wines", "en:red-wines"], null)).toEqual({ isWine: true, isAlcohol: true });
  });
  it("l'aceto di vino non è un vino", () => {
    expect(detectAlcohol(["en:condiments", "en:wine-vinegars"], null)).toEqual({ isWine: false, isAlcohol: false });
  });
  it("la vinaigrette non è un vino", () => {
    expect(detectAlcohol(["en:condiments", "en:dressings", "en:vinaigrettes"], null)).toEqual({ isWine: false, isAlcohol: false });
  });
  it("l'acqua frizzante non è un vino", () => {
    expect(detectAlcohol(["en:beverages", "en:waters", "en:sparkling-waters"], null)).toEqual({ isWine: false, isAlcohol: false });
  });
  it("il vino frizzante è un vino", () => {
    expect(detectAlcohol(["en:beverages", "en:alcoholic-beverages", "en:sparkling-wines"], null)).toEqual({ isWine: true, isAlcohol: true });
  });
  it("oltre 1,2% di alcol è alcolico", () => {
    expect(detectAlcohol(["en:beverages"], 5).isAlcohol).toBe(true);
    expect(detectAlcohol(["en:beverages"], 0.5).isAlcohol).toBe(false);
  });
});

import { frequentNames } from "@/lib/cibus";
describe("Cibus: prodotti comprati spesso", () => {
  it("ordina per frequenza ignorando maiuscole", () => {
    expect(frequentNames(["Latte", "pane", "latte", "Uova", "LATTE", "Pane"])).toEqual(["Latte", "pane", "Uova"]);
  });
});
