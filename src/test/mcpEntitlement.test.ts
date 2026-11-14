import { describe, it, expect } from "vitest";
import { isSubscriptionEntitled } from "@/lib/mcp/entitlement";

const now = new Date("2026-11-14T12:00:00Z");

describe("MCP subscription entitlement", () => {
  it("blocks an expired trial", () => {
    expect(isSubscriptionEntitled({ is_active: true, expires_at: "2026-11-13T12:00:00Z" }, now)).toBe(false);
  });
  it("allows an active plan before expiry", () => {
    expect(isSubscriptionEntitled({ is_active: true, expires_at: "2026-12-01T00:00:00Z" }, now)).toBe(true);
  });
  it("blocks an inactive subscription", () => {
    expect(isSubscriptionEntitled({ is_active: false, expires_at: null }, now)).toBe(false);
  });
  it("blocks users with no subscription", () => {
    expect(isSubscriptionEntitled(null, now)).toBe(false);
  });
});
