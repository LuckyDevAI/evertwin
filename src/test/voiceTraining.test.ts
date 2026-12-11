import { describe, expect, it } from "vitest";
import { findLatestTrainedSample } from "@/lib/voiceTraining";

const sample = (id: string, status: string, created_at: string) => ({ id, status, created_at });

describe("Stato della voce salvata nell'account", () => {
  it("non considera addestrata una voce con soli campioni in attesa o in errore", () => {
    expect(findLatestTrainedSample([
      sample("pending", "pending", "2026-12-11T10:00:00Z"),
      sample("error", "error", "2026-12-11T11:00:00Z"),
    ])).toBeUndefined();
  });

  it("usa il campione pronto più recente dopo un riaddestramento", () => {
    const latest = sample("new", "ready", "2026-12-11T12:00:00Z");
    expect(findLatestTrainedSample([
      sample("old", "ready", "2026-12-10T12:00:00Z"),
      sample("pending", "pending", "2026-12-11T13:00:00Z"),
      latest,
    ])).toBe(latest);
  });
});
