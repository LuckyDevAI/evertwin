import { describe, expect, it } from "vitest";
import { activeFunctionNames } from "@/components/FunctionsShowcase";
import {
  FAQ_FUNCTION_CATALOG,
  FAQ_FUNCTION_KNOWLEDGE,
  FAQ_GUEST_LIMIT,
  FAQ_GUEST_WINDOW_SECONDS,
} from "../../supabase/functions/_shared/faq-function-catalog";

describe("Base conoscenza F.A.Q.", () => {
  it("copre esattamente tutte le 53 funzioni attive, senza doppioni", () => {
    expect(FAQ_FUNCTION_CATALOG).toHaveLength(53);
    expect(new Set(activeFunctionNames).size).toBe(53);
    expect(FAQ_FUNCTION_CATALOG.map((fn) => fn.name).sort()).toEqual([...activeFunctionNames].sort());
  });

  it("spiega scopo e percorso di apertura di ogni funzione", () => {
    for (const fn of FAQ_FUNCTION_CATALOG) {
      expect(fn.description.length).toBeGreaterThan(20);
      expect(fn.location).toContain("/home?tab=");
      expect(FAQ_FUNCTION_KNOWLEDGE).toContain(fn.name);
      expect(FAQ_FUNCTION_KNOWLEDGE).toContain(fn.description);
      expect(FAQ_FUNCTION_KNOWLEDGE).toContain(fn.location);
    }
    expect(FAQ_FUNCTION_KNOWLEDGE).not.toContain("Dieta Smart");
  });

  it("limita gli ospiti a 5 domande in una finestra di un'ora", () => {
    expect(FAQ_GUEST_LIMIT).toBe(5);
    expect(FAQ_GUEST_WINDOW_SECONDS).toBe(3600);
  });
});
