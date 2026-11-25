import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ load: vi.fn(), remember: vi.fn(), register: vi.fn() }));
vi.mock("@/lib/biometricSetup", () => ({ loadBiometricSetup: mocks.load, rememberBiometricSetup: mocks.remember, shouldOfferBiometricSetup: (s: { supported: boolean; enabled: boolean; handled: boolean }) => s.supported && !s.enabled && !s.handled }));
vi.mock("@/lib/webauthn", () => ({ registerBiometric: mocks.register }));
vi.mock("@/hooks/useLanguage", () => ({ useLanguage: () => ({ currentLanguage: "it" }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
import { BiometricAccessProvider, BiometricSettings } from "@/components/BiometricAccess";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.load.mockResolvedValue({ supported: true, enabled: false, handled: false });
  mocks.remember.mockResolvedValue(undefined);
  mocks.register.mockResolvedValue(true);
});
afterEach(cleanup);
const setup = () => render(<BiometricAccessProvider userId="account-a"><BiometricSettings /></BiometricAccessProvider>);

describe("Optional biometric activation", () => {
  it("never requests biometric permission before the user chooses activation", async () => {
    setup();
    await waitFor(() => expect(mocks.load).toHaveBeenCalledWith("account-a"));
    expect(mocks.register).not.toHaveBeenCalled();
  });
  it("recovers a failed availability check without dismissing setup or registering before consent", async () => {
    mocks.load.mockRejectedValueOnce(new Error("Native bridge unavailable"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Riprova" }));
    await screen.findByRole("button", { name: "Non ora" });
    expect(mocks.load).toHaveBeenCalledTimes(2);
    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.remember).not.toHaveBeenCalled();
  });
  it("allows declining without registering and keeps account activation available", async () => {
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Non ora" }));
    expect(mocks.remember).toHaveBeenCalledWith("account-a");
    expect(mocks.register).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Registra passkey su questo dispositivo" }));
    await waitFor(() => expect(mocks.register).toHaveBeenCalledWith("account-a"));
  });
  it("only marks enabled after successful server-verified registration", async () => {
    mocks.load.mockResolvedValue({ supported: true, enabled: false, handled: true });
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Registra passkey su questo dispositivo" }));
    await waitFor(() => expect(mocks.remember).toHaveBeenCalledWith("account-a"));
  });
  it("keeps activation retryable and does not save success on a real failure", async () => {
    mocks.load.mockResolvedValue({ supported: true, enabled: false, handled: true });
    mocks.register.mockRejectedValueOnce(new Error("network unavailable"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Registra passkey su questo dispositivo" }));
    await screen.findByRole("alert");
    expect(mocks.remember).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Registra passkey su questo dispositivo" }));
    await waitFor(() => expect(mocks.register).toHaveBeenCalledTimes(2));
  });
  it("does not record cancellation as successful activation", async () => {
    mocks.load.mockResolvedValue({ supported: true, enabled: false, handled: true });
    mocks.register.mockRejectedValue(new DOMException("User cancelled", "NotAllowedError"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Registra passkey su questo dispositivo" }));
    await screen.findByRole("alert");
    expect(mocks.remember).not.toHaveBeenCalled();
  });
  it("prevents duplicate registrations while the device confirmation is pending", async () => {
    mocks.load.mockResolvedValue({ supported: true, enabled: false, handled: true });
    mocks.register.mockReturnValue(new Promise(() => {}));
    setup();
    const activate = await screen.findByRole("button", { name: "Registra passkey su questo dispositivo" });
    fireEvent.click(activate);
    fireEvent.click(activate);
    expect(mocks.register).toHaveBeenCalledTimes(1);
  });
});