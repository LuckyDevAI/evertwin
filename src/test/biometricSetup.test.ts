import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), supported: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("@/lib/webauthn", () => ({ isPlatformAuthenticatorAvailable: mocks.supported }));
vi.mock("@/lib/userPreferences", () => ({ PREF_KEYS: { biometricSetup: "biometric_setup_handled" } }));
import { loadBiometricSetup, rememberBiometricSetup, shouldOfferBiometricSetup } from "@/lib/biometricSetup";

function queries(credentials: unknown[] = [], preference: boolean | null = null, error: unknown = null) {
  const eq = vi.fn();
  const upsert = vi.fn().mockResolvedValue({ error: null });
  mocks.from.mockImplementation(table => {
    const builder = { select: () => builder, eq: (...args: unknown[]) => { eq(...args); return builder; },
      limit: async () => ({ data: credentials, error }), maybeSingle: async () => ({ data: preference === null ? null : { value: preference }, error: null }), upsert };
    return builder;
  });
  return { eq, upsert };
}
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); mocks.supported.mockResolvedValue(true); });

describe("Biometric first-login rules", () => {
  it("offers activation after first sign-in when no credential is registered", async () => {
    queries();
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("first-login"))).toBe(true);
  });
  it("does not offer activation if biometrics are already enabled", async () => {
    queries([{ id: "existing" }]);
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("enabled-account"))).toBe(false);
  });
  it("does not offer activation again after Not now, including another device", async () => {
    queries([], true);
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("dismissed-account"))).toBe(false);
  });
  it("does not offer biometrics on an unsupported device", async () => {
    queries(); mocks.supported.mockResolvedValue(false);
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("unsupported-account"))).toBe(false);
  });
  it("does not mistake a network failure for disabled biometrics", async () => {
    queries([], null, new Error("offline"));
    await expect(loadBiometricSetup("offline-account")).rejects.toThrow("offline");
  });
  it("does not mistake a failed native availability check for unsupported hardware", async () => {
    queries(); mocks.supported.mockRejectedValue(new Error("Native bridge unavailable"));
    await expect(loadBiometricSetup("iphone-account")).rejects.toThrow("Native bridge unavailable");
  });
  it("isolates dismissal and credential lookups by account", async () => {
    const { eq, upsert } = queries();
    await rememberBiometricSetup("account-a");
    expect(upsert).toHaveBeenCalledWith({ user_id: "account-a", key: "biometric_setup_handled", value: true }, { onConflict: "user_id,key" });
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("account-a"))).toBe(false);
    expect(shouldOfferBiometricSetup(await loadBiometricSetup("account-b"))).toBe(true);
    expect(eq).toHaveBeenCalledWith("user_id", "account-b");
  });
});