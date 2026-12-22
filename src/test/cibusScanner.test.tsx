import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CibusProduct } from "@/lib/cibus";

const mocks = vi.hoisted(() => ({
  decode: vi.fn(), stop: vi.fn(), fetchProduct: vi.fn(), insert: vi.fn(),
  request: vi.fn(), settings: vi.fn(),
  onScan: undefined as undefined | ((result: { getText: () => string }) => void),
}));
vi.mock("@zxing/browser", () => ({ BrowserMultiFormatReader: class {
  decodeFromConstraints(...args: unknown[]) {
    mocks.onScan = args[2] as typeof mocks.onScan;
    return mocks.decode(...args);
  }
} }));
vi.mock("@/lib/devicePermissions", () => ({ requestDevicePermission: mocks.request, openDevicePermissionSettings: mocks.settings }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: {
    getSession: async () => ({ data: { session: { user: { id: "account-a" } } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
  },
  from: () => {
    const chain = { select: () => chain, eq: () => chain, order: () => chain,
      limit: () => Promise.resolve({ data: [], error: null }),
      insert: (...args: unknown[]) => { mocks.insert(...args); return Promise.resolve({ error: null }); },
      then: (resolve: (value: unknown) => void) => Promise.resolve({ data: [], error: null }).then(resolve),
    };
    return chain;
  },
} }));
vi.mock("@/hooks/useCibusPreferences", () => ({ useCibusPreferences: () => ({ selected: [], ready: true, pending: false, change: vi.fn() }) }));
vi.mock("@/lib/cibusCache", () => ({ readCachedFoods: async () => [], cacheFoods: async () => {}, cacheFoodImage: async () => {}, filterCachedFoods: () => [], clearCachedFoods: async () => {} }));
vi.mock("@/lib/cibus", async importOriginal => ({ ...(await importOriginal<typeof import("@/lib/cibus")>()), fetchProduct: mocks.fetchProduct }));
import { Cibus } from "@/components/cibus/Cibus";
import { BarcodeScanner } from "@/components/cibus/BarcodeScanner";

const product: CibusProduct = {
  ean: "3017620422003", name: "Nutella", brand: "Ferrero", imageUrl: null,
  score: 36, nutrition: 10, additives: 100, organic: 0, nutriscore: "E", additivesCount: 0,
  isAlcohol: false, isWine: false, alcohol: null, categories: "spreads", origin: "Italia",
};
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear(); mocks.onScan = undefined;
  mocks.decode.mockResolvedValue({ stop: mocks.stop });
  mocks.request.mockResolvedValue("granted");
  mocks.settings.mockResolvedValue(false);
  mocks.fetchProduct.mockResolvedValue(product);
});
afterEach(cleanup);

describe("Spesa Smart continuous scanner", () => {
  it("keeps the same camera running while successive scans replace the product", async () => {
    render(<Cibus />);
    await waitFor(() => expect(mocks.decode).toHaveBeenCalledTimes(1));
    await act(async () => { mocks.onScan?.({ getText: () => product.ean }); });
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ ean: "3017620422003", user_id: "account-a" })));
    mocks.fetchProduct.mockResolvedValue({ ...product, ean: "8000500310427", name: "Secondo prodotto" });
    await act(async () => { mocks.onScan?.({ getText: () => "8000500310427" }); });
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ ean: "8000500310427" })));
    expect(mocks.decode).toHaveBeenCalledTimes(1);
    expect(mocks.stop).not.toHaveBeenCalled();
  });
  it("retries camera access after permission is denied instead of losing the video element", async () => {
    mocks.decode.mockRejectedValueOnce(new Error("Permission denied"));
    render(<Cibus />);
    const retry = await screen.findByRole("button", { name: "Attiva fotocamera" });
    await act(async () => { retry.click(); });
    await waitFor(() => expect(mocks.decode).toHaveBeenCalledTimes(2));
    expect(mocks.request).toHaveBeenCalledWith("camera");
  });
  it("does not retry a blocked camera and offers manual settings", async () => {
    mocks.decode.mockRejectedValueOnce(new DOMException("blocked", "NotAllowedError"));
    mocks.request.mockResolvedValue("denied");
    render(<BarcodeScanner onScanSuccess={vi.fn()} />);
    const retry = await screen.findByRole("button", { name: "Attiva fotocamera" });
    await act(async () => { retry.click(); });
    expect(mocks.decode).toHaveBeenCalledTimes(1);
    await act(async () => { screen.getByRole("button", { name: "Apri impostazioni" }).click(); });
    expect(screen.getByRole("status")).toHaveTextContent("Autorizzazioni → Fotocamera");
  });
  it("falls back to basic constraints only on compatibility errors", async () => {
    mocks.decode.mockRejectedValueOnce(new DOMException("unsupported", "OverconstrainedError"));
    render(<BarcodeScanner onScanSuccess={vi.fn()} />);
    await waitFor(() => expect(mocks.decode).toHaveBeenCalledTimes(2));
    expect(mocks.decode.mock.calls[1][0]).toEqual({ audio: false, video: { facingMode: { ideal: "environment" } } });
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("distinguishes an occupied camera from missing permission", async () => {
    mocks.decode.mockRejectedValueOnce(new DOMException("busy", "NotReadableError"));
    render(<BarcodeScanner onScanSuccess={vi.fn()} />);
    expect(await screen.findByText(/La fotocamera è occupata/)).toBeVisible();
    expect(mocks.decode).toHaveBeenCalledTimes(1);
  });
});