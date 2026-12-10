import { describe, it, expect } from "vitest";
import { normalizeState, sameSnapshot } from "@/lib/permissionMonitor";

describe("permission monitor", () => {
  it("normalizes browser and native states", () => {
    expect(normalizeState("default")).toBe("prompt");
    expect(normalizeState("prompt-with-rationale")).toBe("prompt");
    expect(normalizeState("granted")).toBe("granted");
    expect(normalizeState("denied")).toBe("denied");
    expect(normalizeState(undefined)).toBe("unsupported");
  });
  it("saves only when a permission changes", () => {
    const a = { location: "granted", microphone: "prompt", camera: "denied", notifications: "granted" } as const;
    expect(sameSnapshot(null, a)).toBe(false);
    expect(sameSnapshot(a, { ...a })).toBe(true);
    expect(sameSnapshot(a, { ...a, microphone: "denied" })).toBe(false);
  });
});
