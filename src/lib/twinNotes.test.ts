import { describe, it, expect } from "vitest";
import { extractMemorizeCommand, buildTwinNote } from "./twinNotes";

describe("memorizza", () => {
  it("riconosce memorizza, memoria e ricorda all'inizio", () => {
    expect(extractMemorizeCommand("Memorizza: il caffè lo bevo amaro")).toBe("il caffè lo bevo amaro");
    expect(extractMemorizeCommand("memoria adoro il mare")).toBe("adoro il mare");
    expect(extractMemorizeCommand("ricorda che odio il traffico")).toBe("che odio il traffico");
  });
  it("ignora frasi normali e comandi vuoti", () => {
    expect(extractMemorizeCommand("che bella memoria hai")).toBeNull();
    expect(extractMemorizeCommand("memorizza")).toBeNull();
  });
  it("crea un file data_parola.md", () => {
    const n = buildTwinNote("caffè amaro", new Date(2026, 10, 3, 10));
    expect(n.file_name).toBe("2026-11-03_caffe.md");
    expect(n.content).toContain("caffè amaro");
  });
});
