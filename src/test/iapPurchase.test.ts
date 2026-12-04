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
  delete (window as any).WebToNativeInterface;
  delete (window as any).androidCBHook;
  vi.useRealTimers();
});

describe("Acquisto in-app", () => {
  it("esclude Argento dal catalogo e rifiuta nuovi acquisti prima di aprire lo store", async () => {
    const inAppPurchase = vi.fn();
    setBridge({ inAppPurchase, getAllPurchases: () => {} });
    const { result } = renderHook(() => useInAppPurchases());
    expect(result.current.products.map(p => p.plan)).toEqual([
      "oro", "platino", "palladio", "uranio", "plutonio", "einstenio",
    ]);
    let res: any;
    await act(async () => { res = await result.current.purchase("eterny_argent"); });
    expect(res.reason).toBe("retired_product");
    expect(inAppPurchase).not.toHaveBeenCalled();
  });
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
      res = await result.current.purchase("eterny_oro");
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
      res = await result.current.purchase("eterny_oro");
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
      res = await result.current.purchase("eterny_oro");
    });
    await vi.advanceTimersByTimeAsync(46000);
    await p;

    expect(res.ok).toBe(false);
    expect(res.reason).toBe("timeout");
    expect(result.current.purchasing).toBeNull();
  });

  it("riceve il risultato Android anche dal callback globale WebToNative", async () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36",
      configurable: true,
    });
    (window as any).WebToNativeInterface = {
      getAndroidVersion: () => "15",
      inAppPurchase: vi.fn(() => {
        setTimeout(() => {
          (window as any).androidCBHook(JSON.stringify({
            type: "inAppPurchase",
            isSuccess: true,
            transactionId: "android_tx_1",
            receiptData: "android_receipt",
          }));
        }, 10);
      }),
      getAllPurchases: vi.fn(),
    };

    const { result } = renderHook(() => useInAppPurchases("11112222-3333-4444-5555-666677778888"));
    await waitFor(() => expect(result.current.ready).toBe(true));

    let res: any;
    await act(async () => {
      res = await result.current.purchase("eterny_oro");
    });

    expect(res.ok).toBe(true);
    expect((window as any).WebToNativeInterface.inAppPurchase).toHaveBeenCalledWith(
      expect.stringContaining('"productType":"SUBS"'),
    );
    expect(invoke).toHaveBeenCalledWith("validate-purchase", expect.objectContaining({
      body: expect.objectContaining({ platform: "android", productId: "eterny_oro" }),
    }));
  });

  it("riceve la risposta Android quando il bridge usa reqType", async () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36",
      configurable: true,
    });
    (window as any).WebToNativeInterface = {
      getAndroidVersion: () => "15",
      inAppPurchase: vi.fn(() => {
        setTimeout(() => {
          (window as any).androidCBHook(JSON.stringify({
            reqType: "inAppPurchase",
            isSuccess: true,
            transactionId: "android_tx_req_type",
            receiptData: "android_receipt",
          }));
        }, 10);
      }),
      getAllPurchases: vi.fn(),
    };

    const { result } = renderHook(() => useInAppPurchases("11112222-3333-4444-5555-666677778888"));
    await waitFor(() => expect(result.current.ready).toBe(true));

    let res: any;
    await act(async () => {
      res = await result.current.purchase("eterny_oro");
    });

    expect(res.ok).toBe(true);
    expect(invoke).toHaveBeenCalledWith("validate-purchase", expect.objectContaining({
      body: expect.objectContaining({ transactionId: "android_tx_req_type" }),
    }));
  });
});

describe("Ripristino acquisti", () => {
  it("continua a validare i precedenti acquisti Argento nel ripristino", async () => {
    setBridge({
      inAppPurchase: () => {},
      getAllPurchases: ({ callback }: any) => callback({ purchases: [{
        productId: "eterny_argent", transactionId: "legacy_argento_transaction",
      }] }),
    });
    const { result } = renderHook(() => useInAppPurchases());
    await act(async () => { expect((await result.current.restorePurchases()).ok).toBe(true); });
    expect(invoke).toHaveBeenCalledWith("validate-purchase", expect.objectContaining({
      body: expect.objectContaining({ productId: "eterny_argent", restore: true }),
    }));
  });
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

  it("legge purchaseData nel formato restituito da Google Play", async () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36",
      configurable: true,
    });
    (window as any).WebToNativeInterface = {
      getAndroidVersion: () => "15",
      inAppPurchase: vi.fn(),
      getAllPurchases: vi.fn(() => {
        setTimeout(() => {
          (window as any).androidCBHook(JSON.stringify({
            reqType: "purchaseList",
            isSuccess: true,
            purchaseData: [{
              productId: "eterny_oro",
              purchaseToken: "play_purchase_token",
              receiptData: "android_receipt",
            }],
          }));
        }, 10);
      }),
    };

    const { result } = renderHook(() => useInAppPurchases("11112222-3333-4444-5555-666677778888"));
    await waitFor(() => expect(result.current.ready).toBe(true));

    let res: any;
    await act(async () => {
      res = await result.current.restorePurchases();
    });

    expect(res.ok).toBe(true);
    expect(invoke).toHaveBeenCalledWith("validate-purchase", expect.objectContaining({
      body: expect.objectContaining({
        platform: "android",
        productId: "eterny_oro",
        transactionId: "play_purchase_token",
        restore: true,
      }),
    }));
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
