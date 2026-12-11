import { describe, expect, it } from "vitest";
import { normalizeDashboardPrefs } from "@/lib/functionDashboardPrefs";

describe("Dashboard preferences after a function rename", () => {
  it("preserves favorite shortcuts, recent order and accumulated usage", () => {
    const original = {
      recent: ["Cibus", "Spesa", "Spesa Smart", "Timer"],
      favorites: ["Cibus", "Spesa Smart", "Spesa"],
      usage: { Cibus: 7, "Spesa Smart": 3, Spesa: 4, Timer: 2 },
    };
    const normalized = normalizeDashboardPrefs(original);
    expect(normalized.favorites).toHaveLength(2);
    expect(normalized.recent).toHaveLength(3);
    expect(normalized.recent[0]).toBe(normalized.favorites[0]);
    expect(normalized.recent.slice(1)).toEqual(["Spesa", "Timer"]);
    expect(normalized.usage[normalized.favorites[0]]).toBe(10);
    expect(normalized.usage.Spesa).toBe(4);
    expect(normalized.usage.Timer).toBe(2);
    expect(normalizeDashboardPrefs(normalized)).toEqual(normalized);
    expect(original.usage.Cibus).toBe(7);
    expect(original.favorites).toHaveLength(3);
  });

  it("mantiene preferiti, recenti e utilizzi di VoiceSuite dopo il passaggio ad Addestrami", () => {
    const normalized = normalizeDashboardPrefs({
      recent: ["VoiceSuite", "Timer"],
      favorites: ["VoiceSuite"],
      usage: { VoiceSuite: 6, Addestrami: 2 },
    });

    expect(normalized.recent).toEqual(["Addestrami", "Timer"]);
    expect(normalized.favorites).toEqual(["Addestrami"]);
    expect(normalized.usage.Addestrami).toBe(8);
    expect(normalized.usage.VoiceSuite).toBeUndefined();
  });
});