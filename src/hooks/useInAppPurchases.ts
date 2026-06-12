import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isNativeApp } from "@/hooks/useIsNativeApp";

// Product IDs - must match App Store Connect / Google Play Console
const SUBSCRIPTION_PRODUCTS = [
  { id: "eterny_argent", plan: "argento", label: "ARGENTO", storageGb: 5, priceYearly: 10, isLifetime: false },
  { id: "eterny_oro", plan: "oro", label: "ORO", storageGb: 15, priceYearly: 20, isLifetime: false },
  { id: "eterny_platino", plan: "platino", label: "PLATINO", storageGb: 30, priceYearly: 30, isLifetime: false },
  { id: "eterny_palladio", plan: "palladio", label: "PALLADIO", storageGb: 70, priceYearly: 50, isLifetime: false },
  { id: "eterny_uranio", plan: "uranio", label: "URANIO", storageGb: 120, priceYearly: 70, isLifetime: false },
  { id: "eterny_plutonio", plan: "plutonio", label: "PLUTONIO", storageGb: 200, priceYearly: 100, isLifetime: false },
  { id: "eterny_einstenio_lifetime", plan: "einstenio", label: "EINSTENIO", storageGb: 300, priceYearly: 991, isLifetime: true },
];

export type IAPProduct = {
  id: string;
  plan: string;
  label: string;
  storageGb: number;
  priceYearly: number;
  isLifetime: boolean;
  storePrice?: string;
  canPurchase: boolean;
  owned: boolean;
};

export type IAPState = {
  ready: boolean;
  products: IAPProduct[];
  loading: boolean;
  purchasing: string | null;
  error: string | null;
  currentPlan: string | null;
  platform: "android" | "ios" | "web";
};

type NativePurchaseBridge = {
  inAppPurchase?: (params: any) => void;
  getAllPurchases?: (params: { callback: (data: any) => void }) => void;
};

const getNativeBridge = (): NativePurchaseBridge | null => {
  const bridge =
    (window as any).WTN ??
    (window as any).w2n ??
    (window as any).WebToNative ??
    (window as any).nativeApp;

  return bridge && typeof bridge === "object" ? bridge : null;
};

const detectPlatform = (): "android" | "ios" | "web" => {
  if (typeof navigator === 'undefined') return "web";
  const ua = (navigator.userAgent || '').toLowerCase();
  const isIPadOS = navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1;
  const isIOSUA = /iphone|ipad|ipod/.test(ua) || isIPadOS
    || ((navigator as any).userAgentData?.platform === 'iOS');
  const isAndroidUA = /android/.test(ua);

  // Apple's review sandbox loads the page before WebToNative injects the JS
  // bridge, so isNativeApp() can be false on the first render. We must still
  // expose the IAP UI on iOS so reviewers can see and trigger purchases.
  if (isIOSUA) return "ios";
  if (isAndroidUA && isNativeApp()) return "android";
  return "web";
};

/** Check if WebToNative IAP bridge is available */
const hasWTNBridge = (): boolean => {
  return !!getNativeBridge()?.inAppPurchase;
};

export const useInAppPurchases = (userId?: string) => {
  const platform = detectPlatform();

  const [state, setState] = useState<IAPState>({
    ready: false,
    products: SUBSCRIPTION_PRODUCTS.map((p) => ({
      ...p,
      canPurchase: true, // WebToNative handles availability natively
      owned: false,
    })),
    loading: true,
    purchasing: null,
    error: null,
    currentPlan: null,
    platform,
  });

  // Fetch current subscription from DB
  useEffect(() => {
    if (!userId) return;
    const fetchSub = async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("plan, is_active")
        .eq("user_id", userId)
        .eq("is_active", true)
        .maybeSingle();
      if (data) {
        setState((s) => ({ ...s, currentPlan: data.plan }));
      }
    };
    fetchSub();
  }, [userId]);

  // Initialize - check for WebToNative bridge
  useEffect(() => {
    if (platform === "web") {
      setState((s) => ({
        ...s,
        loading: false,
        ready: false,
        error: null,
      }));
      return;
    }

    let attempts = 0;
    const maxAttempts = 12;

    const checkBridge = () => {
      if (hasWTNBridge()) {
        console.log("[IAP] WebToNative bridge detected");
        setState((s) => ({ ...s, ready: true, loading: false }));
        return true;
      }

      attempts += 1;
      if (attempts >= maxAttempts) {
        console.warn("[IAP] WebToNative bridge not available after timeout — buttons will show toast");
        setState((s) => ({
          ...s,
          loading: false,
          ready: false,
          error: null,
        }));
        return true;
      }

      return false;
    };

    if (checkBridge()) return;

    const interval = window.setInterval(() => {
      if (checkBridge()) {
        window.clearInterval(interval);
      }
    }, 250);

    window.addEventListener("load", checkBridge);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("load", checkBridge);
    };
  }, [platform]);

  const purchase = useCallback(
    async (productId: string): Promise<{ ok: boolean; reason?: string }> => {
      console.log("[IAP] purchase() invoked for", productId, "platform:", platform);
      const bridge = getNativeBridge();
      if (!bridge?.inAppPurchase) {
        console.warn("[IAP] purchase() called but WebToNative bridge missing");
        setState((s) => ({ ...s, error: null, purchasing: null }));
        return { ok: false, reason: "no_bridge" };
      }

      setState((s) => ({ ...s, purchasing: productId, error: null }));

      const product = SUBSCRIPTION_PRODUCTS.find((p) => p.id === productId);
      if (!product) {
        setState((s) => ({ ...s, purchasing: null, error: "Prodotto non trovato" }));
        return { ok: false, reason: "product_not_found" };
      }

      // Apple Guideline 2.1(b): safety timeout per garantire feedback al revisore
      // se il callback nativo non arriva mai (sandbox stalls, product mismatch).
      return new Promise<{ ok: boolean; reason?: string }>((resolve) => {
        let settled = false;
        const safetyTimeout = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          console.warn("[IAP] Purchase callback timeout for", productId);
          setState((s) =>
            s.purchasing === productId ? { ...s, purchasing: null, error: null } : s,
          );
          resolve({ ok: false, reason: "timeout" });
        }, 30000);

        try {
          const purchaseParams: any = {
            productId,
            callback: async (data: any) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(safetyTimeout);
              console.log("[IAP] Purchase callback:", data);

              if (data?.isSuccess) {
                try {
                  const { error: valError } = await supabase.functions.invoke("validate-purchase", {
                    body: {
                      platform,
                      productId,
                      receipt: data.receiptData,
                      transactionId: data.transactionId || data.orderId || data.purchaseToken,
                    },
                  });

                  if (valError) {
                    console.error("[IAP] Validation error:", valError);
                    setState((s) => ({ ...s, error: null, purchasing: null }));
                    resolve({ ok: false, reason: "validation_failed" });
                  } else {
                    if (userId) {
                      const { data: sub } = await supabase
                        .from("subscriptions")
                        .select("plan, is_active")
                        .eq("user_id", userId)
                        .eq("is_active", true)
                        .maybeSingle();
                      if (sub) {
                        setState((s) => ({ ...s, currentPlan: sub.plan, purchasing: null }));
                      } else {
                        setState((s) => ({ ...s, purchasing: null }));
                      }
                    } else {
                      setState((s) => ({ ...s, purchasing: null }));
                    }
                    resolve({ ok: true });
                  }
                } catch (err: any) {
                  console.error("[IAP] Validation exception:", err);
                  setState((s) => ({ ...s, error: null, purchasing: null }));
                  resolve({ ok: false, reason: "validation_exception" });
                }
              } else {
                console.warn("[IAP] Purchase not successful:", data);
                setState((s) => ({ ...s, purchasing: null, error: null }));
                const reason = data?.isCancelled || data?.cancelled ? "cancelled" : "store_error";
                resolve({ ok: false, reason });
              }
            },
          };

          if (platform === "android") {
            purchaseParams.productType = product.isLifetime ? "INAPP" : "SUBS";
            purchaseParams.isConsumable = false;
          }

          console.log("[IAP] Calling bridge.inAppPurchase with", { productId, platform });
          bridge.inAppPurchase(purchaseParams);
        } catch (err: any) {
          settled = true;
          window.clearTimeout(safetyTimeout);
          console.error("[IAP] Purchase error:", err);
          setState((s) => ({ ...s, error: null, purchasing: null }));
          resolve({ ok: false, reason: "exception" });
        }
      });
    },
    [platform, userId],
  );

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    const bridge = getNativeBridge();
    if (!bridge?.getAllPurchases) {
      setState((s) => ({ ...s, error: null }));
      return false;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    try {
      return await new Promise<boolean>((resolve) => {
        bridge.getAllPurchases!({
          callback: async (data: any) => {
            console.log("[IAP] Restore callback:", data);

            const rawPurchases = Array.isArray(data)
              ? data
              : Array.isArray(data?.purchases)
                ? data.purchases
                : data
                  ? [data]
                  : [];

            const restoredPurchases = rawPurchases
              .map((entry: any) => ({
                productId: entry.productId || entry.id,
                transactionId:
                  entry.transactionId ||
                  entry.orderId ||
                  entry.purchaseToken ||
                  entry.originalTransactionId,
                receipt: entry.receiptData || entry.receipt || data?.receiptData || data?.receipt,
              }))
              .filter((entry: any) => entry.productId && entry.transactionId);

            if (restoredPurchases.length === 0) {
              setState((s) => ({ ...s, loading: false, error: null }));
              resolve(false);
              return;
            }

            const results = await Promise.all(
              restoredPurchases.map((entry: any) =>
                supabase.functions.invoke("validate-purchase", {
                  body: {
                    platform,
                    productId: entry.productId,
                    transactionId: entry.transactionId,
                    receipt: entry.receipt,
                    restore: true,
                  },
                }),
              ),
            );

            const hasValidationError = results.some((result) => result.error);

            if (userId) {
              const { data: sub } = await supabase
                .from("subscriptions")
                .select("plan, is_active")
                .eq("user_id", userId)
                .eq("is_active", true)
                .maybeSingle();

              if (sub) {
                setState((s) => ({ ...s, currentPlan: sub.plan, loading: false, error: null }));
                resolve(true);
                return;
              }
            }

            setState((s) => ({
              ...s,
              loading: false,
              error: hasValidationError ? "Ripristino acquisti non riuscito" : null,
            }));
            resolve(!hasValidationError);
          },
        });
      });
    } catch (err: any) {
      console.error("[IAP] Restore error:", err);
      setState((s) => ({ ...s, error: err.message || "Errore nel ripristino", loading: false }));
      return false;
    }
  }, [platform, userId]);

  return {
    ...state,
    purchase,
    restorePurchases,
    subscriptionProducts: SUBSCRIPTION_PRODUCTS,
  };
};
