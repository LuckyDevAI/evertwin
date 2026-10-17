import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { saveNativeBiometricSecret, unlockWithNativeBiometric } from "@/lib/nativeBiometric";

vi.mock("@/hooks/useIsNativeApp", () => ({ isNativeApp: () => true }));
const host = window as any;

describe("iOS biometric activation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    host.WTN = { Biometric: { show: vi.fn(), saveSecret: vi.fn() } };
    host.iosCBHook = vi.fn();
    host.webkit = { messageHandlers: { webToNativeInterface: { postMessage: vi.fn() } } };
  });
  afterEach(() => { vi.useRealTimers(); delete host.webkit; delete host.WTN; delete host.iosCBHook; });

  it("retains save callback across unrelated events and waits beyond the old five-second cutoff", async () => {
    const saved = saveNativeBiometricSecret("test-refresh", "test@example.invalid");
    await vi.advanceTimersByTimeAsync(6000);
    host.iosCBHook({ type: "nativeDatastore", isSuccess: true });
    expect(localStorage.getItem("eterny_native_bio_enabled")).toBeNull();
    host.iosCBHook(JSON.stringify({ type: "saveBiometricSecret", isSuccess: true }));
    expect(await saved).toBe(true);
    expect(localStorage.getItem("eterny_native_bio_enabled")).toBe("1");
  });

  it("does not enable Face ID when native saving fails", async () => {
    const saved = saveNativeBiometricSecret("test-refresh", "test@example.invalid");
    await vi.advanceTimersByTimeAsync(0);
    host.iosCBHook({ type: "saveBiometricSecret", isSuccess: false });
    expect(await saved).toBe(false);
    expect(localStorage.getItem("eterny_native_bio_enabled")).toBeNull();
  });

  it("saves and reads back the secret through Face ID after unrelated native events", async () => {
    let secret = "";
    host.webkit.messageHandlers.webToNativeInterface.postMessage.mockImplementation((request: any) => {
      host.iosCBHook({ type: "otherNativeEvent" });
      if (request.action === "saveBiometricSecret") {
        secret = request.secret;
        host.iosCBHook({ type: request.action, isSuccess: true });
      } else host.iosCBHook({ type: request.action, isSuccess: true, secret });
    });
    expect(await saveNativeBiometricSecret("latest-refresh", "test@example.invalid")).toBe(true);
    expect(await unlockWithNativeBiometric()).toEqual({ refreshToken: "latest-refresh", email: "test@example.invalid" });
  });

  it("rejects native unlock failures even if a secret is included", async () => {
    const unlocked = unlockWithNativeBiometric();
    host.iosCBHook({ type: "showBiometric", isSuccess: false, secret: "stale-token" });
    await expect(unlocked).rejects.toMatchObject({ name: "NotAllowedError" });
  });
});