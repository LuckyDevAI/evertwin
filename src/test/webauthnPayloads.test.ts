import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), session: vi.fn(), registration: vi.fn(), authentication: vi.fn(), nativeRegistration: vi.fn(), nativeAuthentication: vi.fn(), native: vi.fn(), capacitor: vi.fn() }));
const proxyMocks = vi.hoisted(() => ({ thenLookup: vi.fn(() => { throw new Error('"Webauthn.then()" is not implemented on ios'); }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: mocks.session }, functions: { invoke: mocks.invoke } } }));
vi.mock("@simplewebauthn/browser", () => ({ browserSupportsWebAuthn: () => true, startRegistration: mocks.registration, startAuthentication: mocks.authentication }));
vi.mock("@/lib/nativePlatform", () => ({ isCapacitorNative: mocks.capacitor }));
vi.mock("capacitor-webauthn", () => ({ Webauthn: new Proxy({ startRegistration: mocks.registration, startAuthentication: mocks.authentication }, {
  get(target, key, receiver) {
    if (key === "then") return proxyMocks.thenLookup();
    return Reflect.get(target, key, receiver);
  },
}) }));
vi.mock("@/lib/nativePasskey", () => ({ hasNativePasskeySupport: mocks.native, nativeRegisterPasskey: mocks.nativeRegistration, nativeAuthenticatePasskey: mocks.nativeAuthentication, getNativeDeviceLabel: () => "iCloud" }));
import { registerBiometric, authenticateWithBiometric } from "@/lib/webauthn";

const registration = { id: "credential", rawId: "credential", type: "public-key", clientExtensionResults: {}, response: { clientDataJSON: "client", attestationObject: "attestation" } };
const assertion = { id: "credential", rawId: "credential", type: "public-key", clientExtensionResults: {}, response: { clientDataJSON: "client", authenticatorData: "auth", signature: "signature" } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.native.mockReturnValue(false);
  mocks.capacitor.mockReturnValue(false);
  mocks.session.mockResolvedValue({ data: { session: { user: { id: "account-a" }, access_token: "test-token" } } });
  mocks.invoke.mockImplementation(async (_name, options) => options.body.action === "generate-challenge"
    ? { data: { challenge: "challenge", userId: "account-a", userName: "test@example.test", excludeCredentials: [] }, error: null }
    : { data: { success: true }, error: null });
  mocks.registration.mockResolvedValue(registration);
  mocks.authentication.mockResolvedValue(assertion);
});
afterEach(() => vi.unstubAllGlobals());

describe("WebAuthn verified payloads", () => {
  it.each([false, true])("sends full registration attestation for browser/Capacitor (native=%s)", async capacitor => {
    mocks.capacitor.mockReturnValue(capacitor);
    await registerBiometric();
    expect(mocks.invoke).toHaveBeenLastCalledWith("webauthn-register", expect.objectContaining({ body: expect.objectContaining({ action: "verify-registration", attestation: registration }) }));
    expect(proxyMocks.thenLookup).not.toHaveBeenCalled();
  });
  it.each([false, true])("sends the full assertion for browser/Capacitor sign-in (native=%s)", async capacitor => {
    mocks.capacitor.mockReturnValue(capacitor);
    const fetchMock = vi.fn().mockResolvedValueOnce({ json: async () => ({ challenge: "challenge", allowCredentials: ["credential"] }) })
      .mockResolvedValueOnce({ json: async () => ({ actionLink: "https://example.test/signed-in" }) });
    vi.stubGlobal("fetch", fetchMock);
    await authenticateWithBiometric("test@example.test");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).assertion).toEqual(assertion);
    expect(mocks.authentication).toHaveBeenCalledTimes(1);
    expect(proxyMocks.thenLookup).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it("rejects activation without a signed-in session", async () => {
    mocks.session.mockResolvedValue({ data: { session: null } });
    await expect(registerBiometric("account-a")).rejects.toThrow("Accedi");
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("rejects activation for another account", async () => {
    await expect(registerBiometric("account-b")).rejects.toThrow("Accedi");
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("does not verify a credential after the account changes", async () => {
    mocks.session.mockResolvedValueOnce({ data: { session: { user: { id: "account-a" }, access_token: "test-token" } } })
      .mockResolvedValueOnce({ data: { session: { user: { id: "account-b" }, access_token: "other-token" } } });
    await expect(registerBiometric("account-a")).rejects.toThrow("Account cambiato");
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it("does not report success if the server never confirms registration", async () => {
    mocks.invoke.mockResolvedValueOnce({ data: { challenge: "challenge", userId: "account-a", userName: "test@example.test" }, error: null })
      .mockResolvedValueOnce({ data: {}, error: null });
    await expect(registerBiometric()).rejects.toThrow("Errore nella registrazione");
  });
  it("normalizes full WTN attestation without trusting an unverified public key", async () => {
    mocks.native.mockReturnValue(true);
    mocks.nativeRegistration.mockResolvedValue({ credentialId: "cred+id=", publicKey: "untrusted", clientDataJSON: "client+data=", attestationObject: "attestation/object=" });
    await registerBiometric();
    expect(mocks.invoke).toHaveBeenLastCalledWith("webauthn-register", expect.objectContaining({ body: {
      action: "verify-registration", deviceName: "iCloud", attestation: { id: "cred-id", rawId: "cred-id", type: "public-key", clientExtensionResults: {}, response: { clientDataJSON: "client-data", attestationObject: "attestation_object" } },
    } }));
  });
  it("does not submit incomplete WTN credentials", async () => {
    mocks.native.mockReturnValue(true);
    mocks.nativeRegistration.mockResolvedValue({ credentialId: "credential", publicKey: "key" });
    await expect(registerBiometric()).rejects.toThrow("incompleta");
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it("sends the full WTN assertion for cryptographic verification", async () => {
    mocks.native.mockReturnValue(true);
    mocks.nativeAuthentication.mockResolvedValue({ credentialId: "credential", signature: "signature", authenticatorData: "auth", clientDataJSON: "client" });
    const fetchMock = vi.fn().mockResolvedValueOnce({ json: async () => ({ challenge: "challenge", allowCredentials: ["credential"] }) })
      .mockResolvedValueOnce({ json: async () => ({ actionLink: "https://example.test/signed-in" }) });
    vi.stubGlobal("fetch", fetchMock);
    await authenticateWithBiometric("test@example.test");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).assertion).toEqual(assertion);
  });
});