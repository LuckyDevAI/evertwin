import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  native: false,
  open: vi.fn(),
  request: vi.fn(),
  save: vi.fn(),
  snapshot: { camera: "denied", microphone: "prompt", location: "prompt", notifications: "denied" },
}));
vi.mock("@/lib/nativePlatform", () => ({ isCapacitorNative: () => mocks.native }));
vi.mock("capacitor-native-settings", () => ({
  NativeSettings: { open: mocks.open },
  AndroidSettings: { ApplicationDetails: "application_details" },
  IOSSettings: { App: "app" },
}));
vi.mock("@/lib/geo", () => ({ getApproximatePosition: mocks.request }));
vi.mock("@/lib/userPreferences", () => ({ PREF_KEYS: { devicePermissions: "permissions" }, getUserId: async () => "test", savePreference: mocks.save }));
vi.mock("@/hooks/useLanguage", () => ({ useLanguage: () => ({ currentLanguage: "it" }) }));
vi.mock("@/lib/permissionMonitor", () => ({
  readPermissionSnapshot: async () => ({ ...mocks.snapshot }),
  startPermissionMonitor: (callback: (s: unknown) => void) => { callback({ ...mocks.snapshot }); return () => {}; },
}));

import { shouldShowPermissionsWelcome, openDevicePermissionSettings, requestDevicePermission, PERMISSIONS_WELCOME_KEY } from "@/lib/devicePermissions";
import PermissionsCenter from "@/components/PermissionsCenter";

const allowed = { camera: "granted", microphone: "granted", location: "granted", notifications: "granted" } as const;

describe("permission onboarding rules", () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); mocks.native = false; mocks.open.mockResolvedValue({ status: true }); mocks.save.mockResolvedValue(undefined); });

  it("shows the revised screen even when the old screen was completed", () => {
    const saved = new Set(["gemello-permissions-welcome-done:test"]);
    expect(shouldShowPermissionsWelcome(saved.has(`${PERMISSIONS_WELCOME_KEY}:test`), false, allowed)).toBe(true);
  });
  it("rechecks missing native permissions at a new startup", () => {
    expect(shouldShowPermissionsWelcome(true, true, { ...allowed, camera: "denied" })).toBe(true);
    expect(shouldShowPermissionsWelcome(true, true, { ...allowed, microphone: "prompt" })).toBe(true);
  });
  it("does not reopen completed onboarding with all permissions or a completed browser onboarding", () => {
    expect(shouldShowPermissionsWelcome(true, true, allowed)).toBe(false);
    expect(shouldShowPermissionsWelcome(true, false, { ...allowed, camera: "denied" })).toBe(false);
  });
  it("opens only supported app-specific native settings", async () => {
    mocks.native = true;
    expect(await openDevicePermissionSettings()).toBe(true);
    expect(mocks.open).toHaveBeenCalledWith({ optionAndroid: "application_details", optionIOS: "app" });
  });
  it("returns a manual fallback for browsers and missing native plugins", async () => {
    expect(await openDevicePermissionSettings()).toBe(false);
    expect(mocks.open).not.toHaveBeenCalled();
    mocks.native = true;
    mocks.open.mockResolvedValue({ status: false });
    expect(await openDevicePermissionSettings()).toBe(false);
    mocks.open.mockRejectedValue(new Error("not implemented"));
    expect(await openDevicePermissionSettings()).toBe(false);
  });
  it("saves a successful request rather than an unsupported browser query", async () => {
    mocks.request.mockResolvedValue({});
    expect(await requestDevicePermission("location")).toBe("granted");
    expect(mocks.save).toHaveBeenCalledWith("permissions", expect.objectContaining({ location: "granted" }));
  });
  it("never requests permissions on mount and shows instructions after a settings click", async () => {
    render(<PermissionsCenter />);
    expect(mocks.request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Impostazioni: Fotocamera" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Apri le impostazioni del telefono"));
  });
});