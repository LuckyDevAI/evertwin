/**
 * Verifica il flusso di acquisto/ripristino in-app con un bridge WebToNative simulato:
 * - acquisto riuscito
 * - acquisto annullato
 * - timeout dello Store (45s) senza blocchi
 * - ripristino senza acquisti
 * - ripristino con Store che non risponde (timeout 20s)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";

vi.mock("@/hooks/useIsNativeApp", () => ({
  isNativeApp: () => true,
}));

const invoke = vi.fn(async () => ({ data: { ok: true }, error: null }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
      }),
    }),
    functions: { invoke: (...args: any[]) => invoke(...(args as [])) },
  },
}));

import { useInAppPurchases } from "@/hooks/useInAppPurchases";

const setBridge = (bridge: any) => {
  (window as any).WTN = bridge;
};

beforeEach(() => {
  invoke.mockClear();
  Object.defineProperty(navigator, "userAgent", {
    value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
    configurable: true,
  });
});

afterEach(() => {
  delete (window as any).WTN;
  vi.useRealTimers();
});

describe("Acquisto in-app", () => {
  it("completa l'acquisto quando lo Store risponde con successo", async () => {
    setBridge({
      inAppPurchase: ({ callback }: any) =>
        setTimeout(() => callback({ isSuccess: true, transactionId: "tx_1", receiptData: "r" }), 10),
      getAllPurchases: () => {},
    });

    const { result } = renderHook(() => useInAppPurchases("user-1"));
    await waitFor(() => expect(result.current.ready).toBe(true));

    let res: any;
    await act(async () => {
      res = await result.current.purchase("eterny_argent");
    });

    expect(res.ok).toBe(true);
    expect(invoke).toHaveBeenCalledWith("validate-purchase", expect.anything());
    expect(result.current.purchasing).toBeNull();
  });

  it("riconosce l'annullamento dell'utente", async () => {
    setBridge({
      inAppPurchase: ({ callback }: any) =>
        setTimeout(() => callback({ isSuccess: false, isCancelled: true }), 10),
      getAllPurchases: () => {},
    });

    const { result } = renderHook(() => useInAppPurchases("user-1"));
    let res: any;
    await act(async () => {
      res = await result.current.purchase("eterny_argent");
    });

    expect(res.ok).toBe(false);
    expect(res.reason).toBe("cancelled");
    expect(result.current.purchasing).toBeNull();
  });

  it("non resta appeso se lo Store non risponde (timeout 45s)", async () => {
    vi.useFakeTimers();
    setBridge({ inAppPurchase: () => {}, getAllPurchases: () => {} });

    const { result } = renderHook(() => useInAppPurchases("user-1"));

    let res: any;
    const p = act(async () => {
      res = await result.current.purchase("eterny_argent");
    });
    await vi.advanceTimersByTimeAsync(46000);
    await p;

    expect(res.ok).toBe(false);
    expect(res.reason).toBe("timeout");
    expect(result.current.purchasing).toBeNull();
  });
});

describe("Ripristino acquisti", () => {
  it("segnala che non c'è nulla da ripristinare", async () => {
    setBridge({
      inAppPurchase: () => {},
      getAllPurchases: ({ callback }: any) => setTimeout(() => callback([]), 10),
    });

    const { result } = renderHook(() => useInAppPurchases("user-1"));
    let res: any;
    await act(async () => {
      res = await result.current.restorePurchases();
    });

    expect(res).toEqual({ ok: false, reason: "nothing" });
    expect(result.current.restoring).toBe(false);
  });

  it("interrompe il ripristino dopo 20s se lo Store non risponde", async () => {
    vi.useFakeTimers();
    setBridge({ inAppPurchase: () => {}, getAllPurchases: () => {} });

    const { result } = renderHook(() => useInAppPurchases("user-1"));
    let res: any;
    const p = act(async () => {
      res = await result.current.restorePurchases();
    });
    await vi.advanceTimersByTimeAsync(21000);
    await p;

    expect(res.ok).toBe(false);
    expect(res.reason).toBe("timeout");
    expect(result.current.restoring).toBe(false);
  });

  it("segnala Store non raggiungibile se manca il bridge", async () => {
    vi.useFakeTimers();
    delete (window as any).WTN;

    const { result } = renderHook(() => useInAppPurchases("user-1"));
    let res: any;
    const p = act(async () => {
      res = await result.current.restorePurchases();
    });
    await vi.advanceTimersByTimeAsync(4000);
    await p;

    expect(res.ok).toBe(false);
    expect(res.reason).toBe("no_bridge");
    expect(result.current.restoring).toBe(false);
  });
});
