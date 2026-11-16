import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  capacitor: vi.fn(), platform: vi.fn(), pluginAvailable: vi.fn(),
  native: vi.fn(), browser: vi.fn(), available: vi.fn(),
  thenLookup: vi.fn(() => { throw new Error('"Webauthn.then()" is not implemented on ios'); }),
}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isPluginAvailable: mocks.pluginAvailable } }));
vi.mock("@/lib/nativePlatform", () => ({ isCapacitorNative: mocks.capacitor, getCapacitorPlatform: mocks.platform }));
vi.mock("@simplewebauthn/browser", () => ({ browserSupportsWebAuthn: mocks.browser, startRegistration: vi.fn(), startAuthentication: vi.fn() }));
vi.mock("capacitor-webauthn", () => ({ Webauthn: new Proxy({ isWebAuthnAvailable: mocks.available }, {
  get(target, key, receiver) {
    if (key === "then") return mocks.thenLookup();
    return Reflect.get(target, key, receiver);
  },
}) }));
vi.mock("@/lib/nativePasskey", () => ({ hasNativePasskeySupport: mocks.native, nativeRegisterPasskey: vi.fn(), nativeAuthenticatePasskey: vi.fn(), getNativeDeviceLabel: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { isPlatformAuthenticatorAvailable } from "@/lib/webauthn";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.capacitor.mockReturnValue(true);
  mocks.platform.mockReturnValue("ios");
  mocks.pluginAvailable.mockReturnValue(true);
  mocks.native.mockReturnValue(false);
  mocks.browser.mockReturnValue(false);
  mocks.available.mockResolvedValue({ value: true });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("Native passkey availability", () => {
  it.each(["ios", "android"])("checks %s availability without resolving the native proxy as a Promise", async platform => {
    mocks.platform.mockReturnValue(platform);
    expect(await isPlatformAuthenticatorAvailable()).toBe(true);
    expect(mocks.available).toHaveBeenCalledTimes(1);
    expect(mocks.thenLookup).not.toHaveBeenCalled();
  });
  it("keeps activation available on iOS when the registered native plugin probe rejects once", async () => {
    mocks.available.mockRejectedValueOnce(new Error("Native bridge temporarily unavailable"));
    expect(await isPlatformAuthenticatorAvailable()).toBe(true);
    expect(mocks.available).toHaveBeenCalledTimes(2);
  });
  it("respects an explicit unsupported result from the native iOS plugin", async () => {
    mocks.available.mockResolvedValue({ value: false });
    expect(await isPlatformAuthenticatorAvailable()).toBe(false);
  });
  it("reports an absent iOS plugin as a check failure, not unsupported hardware", async () => {
    mocks.pluginAvailable.mockReturnValue(false);
    await expect(isPlatformAuthenticatorAvailable()).rejects.toThrow();
    expect(mocks.available).not.toHaveBeenCalled();
  });
  it("keeps persistent native check errors retryable instead of claiming unsupported hardware", async () => {
    mocks.available.mockRejectedValue(new Error("Native bridge unavailable"));
    await expect(isPlatformAuthenticatorAvailable()).rejects.toThrow("Native bridge unavailable");
    expect(mocks.available).toHaveBeenCalledTimes(2);
  });
  it("rejects malformed native probe responses instead of treating them as unsupported", async () => {
    mocks.available.mockResolvedValue({});
    await expect(isPlatformAuthenticatorAvailable()).rejects.toThrow();
  });
  it("bounds a silent native callback to two read-only checks without leaving timers running", async () => {
    vi.useFakeTimers();
    mocks.available.mockReturnValue(new Promise(() => {}));
    const check = isPlatformAuthenticatorAvailable();
    const rejection = expect(check).rejects.toThrow("Native passkey check timed out");
    await vi.advanceTimersByTimeAsync(5000);
    await rejection;
    expect(mocks.available).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("preserves the Android native availability result", async () => {
    mocks.platform.mockReturnValue("android");
    mocks.available.mockResolvedValue({ value: false });
    expect(await isPlatformAuthenticatorAvailable()).toBe(false);
  });
  it("does not turn an Android bridge error into hardware unavailability", async () => {
    mocks.platform.mockReturnValue("android");
    mocks.available.mockRejectedValue(new Error("Credential Manager unavailable"));
    await expect(isPlatformAuthenticatorAvailable()).rejects.toThrow("Credential Manager unavailable");
  });
  it("preserves WebToNative support without invoking Capacitor", async () => {
    mocks.capacitor.mockReturnValue(false);
    mocks.native.mockReturnValue(true);
    expect(await isPlatformAuthenticatorAvailable()).toBe(true);
    expect(mocks.available).not.toHaveBeenCalled();
  });
  it("preserves the browser platform-authenticator result", async () => {
    mocks.capacitor.mockReturnValue(false);
    mocks.browser.mockReturnValue(true);
    vi.stubGlobal("PublicKeyCredential", { isUserVerifyingPlatformAuthenticatorAvailable: async () => true });
    expect(await isPlatformAuthenticatorAvailable()).toBe(true);
    expect(mocks.available).not.toHaveBeenCalled();
  });
});