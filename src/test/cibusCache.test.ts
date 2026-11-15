import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cacheFoods, clearCachedFoods, filterCachedFoods, readCachedFoods } from "@/lib/cibusCache";
import type { CibusProduct } from "@/lib/cibus";

const hit = { code: "807680", name: "Pasta integrale", brand: "Barilla", imageUrl: null };
const full: CibusProduct = { ean: hit.code, name: hit.name, brand: hit.brand, imageUrl: null, score: 70, nutrition: 80, additives: 100, organic: 0, nutriscore: "B", additivesCount: 0, isAlcohol: false, isWine: false, alcohol: null, categories: "pastas", origin: "Italia", ingredients: "semola di grano duro", allergens: ["en:gluten"], categoryTags: ["en:pastas"] };
afterEach(async () => { await clearCachedFoods("account-a"); await clearCachedFoods("account-b"); vi.restoreAllMocks(); });
describe("Spesa Smart: archivio senza internet", () => {
  it("mantiene la scheda completa e gli ingredienti tra successive letture", async () => {
    await cacheFoods("account-a", [hit], full);
    const [row] = await readCachedFoods("account-a");
    expect(row?.product?.ingredients).toBe("semola di grano duro");
    expect(row?.product?.allergens).toEqual(["en:gluten"]);
  });
  it("non usa internet per leggere i prodotti salvati", async () => {
    await cacheFoods("account-a", [hit], full);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    expect((await readCachedFoods("account-a"))[0]?.hit.code).toBe("807680");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("separa i prodotti per account", async () => {
    await cacheFoods("account-a", [hit], full);
    expect(await readCachedFoods("account-b")).toEqual([]);
  });
  it("la ricerca per nome e marca funziona anche senza internet", async () => {
    await cacheFoods("account-a", [hit], full);
    expect(filterCachedFoods(await readCachedFoods("account-a"), "BARILLA pasta").map((x) => x.hit.code)).toEqual(["807680"]);
    expect(filterCachedFoods(await readCachedFoods("account-a"), "Latte")).toEqual([]);
  });
  it("filtra per categoria sui dati salvati", async () => {
    await cacheFoods("account-a", [hit], full);
    expect(filterCachedFoods(await readCachedFoods("account-a"), "", "pastas")).toHaveLength(1);
    expect(filterCachedFoods(await readCachedFoods("account-a"), "", "dairies")).toHaveLength(0);
  });
  it("non perde la scheda completa quando lo stesso prodotto ricompare nei risultati", async () => {
    await cacheFoods("account-a", [hit], full);
    await cacheFoods("account-a", [hit]);
    expect((await readCachedFoods("account-a"))[0]?.product?.score).toBe(70);
  });
  it("non aggiorna la data della scheda quando viene ritrovato soltanto il nome", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    await cacheFoods("account-a", [hit], full);
    vi.spyOn(Date, "now").mockReturnValue(2000);
    await cacheFoods("account-a", [hit]);
    expect((await readCachedFoods("account-a"))[0]?.productSavedAt).toBe(1000);
  });
  it("limita le dimensioni dell’archivio", async () => {
    await cacheFoods("account-a", Array.from({ length: 205 }, (_, i) => ({ ...hit, code: String(i) })));
    expect(await readCachedFoods("account-a")).toHaveLength(200);
  });
  it("svuota solo l’archivio dell’account selezionato", async () => {
    await cacheFoods("account-a", [hit]); await cacheFoods("account-b", [hit]);
    await clearCachedFoods("account-a");
    expect(await readCachedFoods("account-a")).toEqual([]);
    expect(await readCachedFoods("account-b")).toHaveLength(1);
  });
});