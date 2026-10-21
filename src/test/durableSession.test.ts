import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {} } }));

import { __test } from "@/lib/durableSession";

describe("native saved session reader", () => {
  it("ignores unrelated native events and accepts only the getAppData answer", () => {
    const got: any[] = [];
    __test.appDataWaiters.push((ev) => got.push(ev));
    __test.dispatchAppData(JSON.stringify({ type: "pushNotification", id: 1 }));
    expect(got).toHaveLength(0);
    __test.dispatchAppData(JSON.stringify({ type: "getAppData", value: "x" }));
    expect(got).toHaveLength(1);
  });

  it("reads tokens saved as a JSON string", () => {
    const value = JSON.stringify({ access_token: "a", refresh_token: "r" });
    expect(__test.extractTokens({ type: "getAppData", value })).toEqual({ access_token: "a", refresh_token: "r" });
    expect(__test.extractTokens({ type: "getAppData", value: "" })).toBeNull();
  });
});

describe("restoreDurableSession single-flight", () => {
  it("returns the same promise for concurrent startup calls", async () => {
    const mod = await import("@/lib/durableSession");
    const a = mod.restoreDurableSession();
    const b = mod.restoreDurableSession();
    expect(a).toBe(b);
    await a;
  });
});
