import { describe, expect, it } from "vitest";
import { organizerConfig, personalHubFeatures } from "@/lib/personalOrganizers";
import { activeFunctionNames } from "@/components/FunctionsShowcase";
import {
  FAQ_FUNCTION_CATALOG,
  FAQ_FUNCTION_KNOWLEDGE,
  FAQ_GUEST_LIMIT,
  FAQ_GUEST_WINDOW_SECONDS,
} from "../../supabase/functions/_shared/faq-function-catalog";

describe("Base conoscenza F.A.Q.", () => {
  it("copre le funzioni e gli strumenti raggruppati, mantenendo i collegamenti precedenti", () => {
    expect(FAQ_FUNCTION_CATALOG).toHaveLength(54);
    const expanded = activeFunctionNames.filter(name => name !== "Personale").concat(personalHubFeatures.map(id => organizerConfig[id].it), "Timer");
    expect(new Set(expanded).size).toBe(54);
    expect(FAQ_FUNCTION_CATALOG.map((fn) => fn.name).sort()).toEqual(expanded.sort());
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
