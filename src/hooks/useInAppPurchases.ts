import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isNativeApp } from "@/hooks/useIsNativeApp";
import { isCapacitorNative, getCapacitorPlatform } from "@/lib/nativePlatform";
import { capacitorPurchaseBridge } from "@/lib/capacitorPurchases";
import { isAvailableForNewPurchase } from "@/lib/subscriptionRules";

// Product IDs - must match App Store Connect / Google Play Console
const SUBSCRIPTION_PRODUCTS = [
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
  restoring: boolean;
  purchasing: string | null;
  error: string | null;
  currentPlan: string | null;
  platform: "android" | "ios" | "web";
};

export type RestoreResult = {
  ok: boolean;
  reason?: "restored" | "nothing" | "timeout" | "no_bridge" | "validation_failed" | "exception";
  errorMessage?: string;
};

type NativePurchaseBridge = {
  inAppPurchase?: (params: any) => void;
  getAllPurchases?: (params: { callback: (data: any) => void }) => void;
};

/**
 * Android: la libreria WebToNative decide la piattaforma UNA sola volta al
 * caricamento. Se l'interfaccia nativa `WebToNativeInterface` viene iniettata
 * dopo, la libreria resta in modalità "WEBSITE" e `inAppPurchase` non fa
 * nulla → timeout di 45s. Qui parliamo direttamente con l'interfaccia Android
 * e installiamo noi l'hook di risposta.
 */
const androidCallbacks: Record<string, (data: any) => void> = {};
const getAndroidInterface = (): any => {
  const iface = typeof window !== "undefined" ? (window as any).WebToNativeInterface : null;
  return iface && typeof iface.inAppPurchase === "function" ? iface : null;
};
const ensureAndroidHook = (iface: any) => {
  if (iface.__gemelloHooked) return;
  const previousInterfaceHook = typeof iface.androidCBHook === "function" ? iface.androidCBHook : null;
  const previousWindowHook = typeof (window as any).androidCBHook === "function"
    ? (window as any).androidCBHook
    : null;
  const dispatch = (raw: any) => {
    let data = raw;
    try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { /* ignore */ }
    // Android bridge responses are not identical across WebToNative builds:
    // current builds use `type`, while older ones route callbacks through
    // `reqType`. Match the vendor dispatcher and accept both.
    const callbackType = data?.reqType || data?.type || data?.action;
    const cb = callbackType ? androidCallbacks[callbackType] : undefined;
    if (cb) {
      delete androidCallbacks[callbackType];
      try { cb(data); } catch (e) { console.error("[IAP] android callback error", e); }
      return;
    }

    // Some Android wrapper versions omit the discriminator entirely. The
    // official WebToNative dispatcher forwards such a response to every
    // registered callback; mirror that behavior so the Store result is not
    // discarded and left waiting until timeout.
    if (!callbackType) {
      Object.entries(androidCallbacks).forEach(([key, pendingCallback]) => {
        delete androidCallbacks[key];
        try { pendingCallback(data); } catch (e) { console.error("[IAP] android callback error", e); }
      });
    }
  };
  const interfaceHook = (raw: any) => {
    dispatch(raw);
    if (previousInterfaceHook) { try { previousInterfaceHook(raw); } catch { /* ignore */ } }
  };
  const windowHook = (raw: any) => {
    dispatch(raw);
    if (previousWindowHook) { try { previousWindowHook(raw); } catch { /* ignore */ } }
  };

  // WebToNative Android versions have used both callback locations. Register
  // both so a late-injected bridge cannot open Google Play and then lose its
  // result, which previously left the app waiting until the 45s timeout.
  iface.androidCBHook = interfaceHook;
  (window as any).androidCBHook = windowHook;
  iface.__gemelloHooked = true;
};
const directAndroidBridge = (iface: any): NativePurchaseBridge => ({
  inAppPurchase: (params: any) => {
    ensureAndroidHook(iface);
    androidCallbacks["inAppPurchase"] = params.callback;
    iface.inAppPurchase(JSON.stringify({
      action: "inAppPurchase",
      productId: params.productId,
      productType: params.productType,
      isConsumable: !!params.isConsumable,
      accountToken: params.accountToken,
    }));
  },
  getAllPurchases: typeof iface.getAllPurchases === "function"
    ? (params) => {
        ensureAndroidHook(iface);
        androidCallbacks["purchaseList"] = params.callback;
        // The official Android bridge expects an object here (unlike
        // inAppPurchase, which expects a JSON string).
        iface.getAllPurchases({ action: "purchaseList" });
      }
    : undefined,
});

const getNativeBridge = (): NativePurchaseBridge | null => {
  if (isCapacitorNative()) return capacitorPurchaseBridge;
  const android = getAndroidInterface();
  if (android) return directAndroidBridge(android);

  const bridge =
    (window as any).WTN ??
    (window as any).w2n ??
    (window as any).WebToNative ??
    (window as any).nativeApp;

  return bridge && typeof bridge === "object" ? bridge : null;
};

const detectPlatform = (): "android" | "ios" | "web" => {
  if (typeof navigator === 'undefined') return "web";
  if (isCapacitorNative()) return getCapacitorPlatform();
  const ua = (navigator.userAgent || '').toLowerCase();
  const isIPadOS = navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1;
  const isIOSUA = /iphone|ipad|ipod/.test(ua) || isIPadOS
    || ((navigator as any).userAgentData?.platform === 'iOS');
  const isAndroidUA = /android/.test(ua);

  // Apple's review sandbox loads the page before WebToNative injects the JS
  // bridge, so isNativeApp() can be false on the first render. We must still
  // expose the IAP UI on iOS so reviewers can see and trigger purchases.
  if (isIOSUA) return "ios";
  if (isAndroidUA && (isNativeApp() || !!(window as any).WebToNativeInterface)) return "android";
  return "web";
};

/** Check if WebToNative IAP bridge is available */
const hasWTNBridge = (): boolean => {
  return !!getNativeBridge()?.inAppPurchase;
};

/** Wait (up to timeoutMs) for the WebToNative bridge to be injected */
const waitForBridge = async (timeoutMs = 5000): Promise<boolean> => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (hasWTNBridge()) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return hasWTNBridge();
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
    restoring: false,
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
    async (
      productId: string,
    ): Promise<{ ok: boolean; reason?: string; errorCode?: string | number; errorMessage?: string; raw?: any }> => {
      const startTs = Date.now();
      const log = (msg: string, extra?: any) => {
        const elapsed = Date.now() - startTs;
        // eslint-disable-next-line no-console
        console.log(`[IAP ${platform} +${elapsed}ms] ${msg}`, extra ?? "");
      };
      log("purchase() invoked", { productId });
      if (!isAvailableForNewPurchase(productId)) {
        return { ok: false, reason: "retired_product", errorMessage: "Questo piano non è più acquistabile. Gli acquisti esistenti restano ripristinabili." };
      }

      // Il bridge può essere iniettato con qualche istante di ritardo: attendi
      // fino a 5s prima di dichiarare lo Store irraggiungibile.
      if (!hasWTNBridge()) {
        setState((s) => ({ ...s, purchasing: productId }));
        await waitForBridge(5000);
      }
      const bridge = getNativeBridge();
      if (!bridge?.inAppPurchase) {
        console.warn("[IAP] WebToNative bridge missing", { hasWindow: typeof window !== "undefined" });
        setState((s) => ({ ...s, error: null, purchasing: null }));
        return { ok: false, reason: "no_bridge", errorMessage: "Bridge WebToNative non disponibile" };
      }

      setState((s) => ({ ...s, purchasing: productId, error: null }));

      const product = SUBSCRIPTION_PRODUCTS.find((p) => p.id === productId);
      if (!product) {
        setState((s) => ({ ...s, purchasing: null, error: "Prodotto non trovato" }));
        return { ok: false, reason: "product_not_found", errorMessage: `Product ID ${productId} non configurato` };
      }

      return new Promise((resolve) => {
        let settled = false;
        const safetyTimeout = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          console.error("[IAP] Purchase callback TIMEOUT (45s)", { productId, platform });
          setState((s) =>
            s.purchasing === productId ? { ...s, purchasing: null, error: null } : s,
          );
          resolve({
            ok: false,
            reason: "timeout",
            errorMessage: "Lo Store non ha risposto entro 45 secondi",
          });
        }, 45000);

        try {
          const purchaseParams: any = {
            productId,
            callback: async (data: any) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(safetyTimeout);
              log("Purchase callback received", data);

              // Estrai informazioni dettagliate sull'errore dal payload nativo
              const errorCode =
                data?.errorCode ??
                data?.code ??
                data?.error?.code ??
                data?.responseCode ??
                undefined;
              const errorMessage =
                data?.errorMessage ??
                data?.message ??
                data?.error?.message ??
                data?.debugMessage ??
                undefined;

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
                    console.error("[IAP] Server validation FAILED", { valError, productId });
                    setState((s) => ({ ...s, error: null, purchasing: null }));
                    resolve({
                      ok: false,
                      reason: "validation_failed",
                      errorMessage: valError.message || "Validazione server fallita",
                      raw: valError,
                    });
                  } else {
                    log("Purchase + validation OK");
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
                  console.error("[IAP] Validation exception", { err, productId });
                  setState((s) => ({ ...s, error: null, purchasing: null }));
                  resolve({
                    ok: false,
                    reason: "validation_exception",
                    errorMessage: err?.message || "Eccezione durante la validazione",
                    raw: err,
                  });
                }
              } else {
                console.warn("[IAP] Purchase not successful", { data, errorCode, errorMessage });
                setState((s) => ({ ...s, purchasing: null, error: null }));
                const isCancel = data?.isCancelled || data?.cancelled || errorCode === 2 || errorCode === "USER_CANCELED";
                const reason = isCancel ? "cancelled" : "store_error";
                resolve({
                  ok: false,
                  reason,
                  errorCode,
                  errorMessage: errorMessage || (isCancel ? "Acquisto annullato dall'utente" : "Errore Store sconosciuto"),
                  raw: data,
                });
              }
            },
          };

          if (platform === "android") {
            purchaseParams.productType = product.isLifetime ? "INAPP" : "SUBS";
            purchaseParams.isConsumable = false;
            purchaseParams.accountToken = userId;
          }

          log("Calling bridge.inAppPurchase", { productId, platform, params: purchaseParams });
          bridge.inAppPurchase(purchaseParams);
        } catch (err: any) {
          settled = true;
          window.clearTimeout(safetyTimeout);
          console.error("[IAP] Exception calling bridge", { err, productId });
          setState((s) => ({ ...s, error: null, purchasing: null }));
          resolve({
            ok: false,
            reason: "exception",
            errorMessage: err?.message || "Eccezione bridge nativo",
            raw: err,
          });
        }
      });
    },
    [platform, userId],
  );

  const restorePurchases = useCallback(async (): Promise<RestoreResult> => {
    if (!getNativeBridge()?.getAllPurchases) {
      await waitForBridge(3000);
    }
    const bridge = getNativeBridge();
    if (!bridge?.getAllPurchases) {
      setState((s) => ({ ...s, error: null, restoring: false }));
      return {
        ok: false,
        reason: "no_bridge",
        errorMessage: "Store non raggiungibile: riapri completamente l'app e riprova.",
      };
    }

    setState((s) => ({ ...s, restoring: true, error: null }));

    try {
      return await new Promise<RestoreResult>((resolve) => {
        let settled = false;
        const done = (result: RestoreResult) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(restoreTimeout);
          resolve(result);
        };
        const restoreTimeout = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          console.error("[IAP] Restore TIMEOUT (20s)");
          setState((s) => ({ ...s, restoring: false, error: null }));
          resolve({
            ok: false,
            reason: "timeout",
            errorMessage: "Lo Store non ha risposto entro 20 secondi",
          });
        }, 20000);

        bridge.getAllPurchases({
          callback: async (data: any) => {
            if (settled) return;
            console.log("[IAP] Restore callback:", data);

            const rawPurchases = Array.isArray(data)
              ? data
              : Array.isArray(data?.purchaseData)
                ? data.purchaseData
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
              setState((s) => ({ ...s, restoring: false, error: null }));
              done({ ok: false, reason: "nothing" });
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
                setState((s) => ({ ...s, currentPlan: sub.plan, restoring: false, error: null }));
                done({ ok: true, reason: "restored" });
                return;
              }
            }

            setState((s) => ({
              ...s,
              restoring: false,
              error: hasValidationError ? "Ripristino acquisti non riuscito" : null,
            }));
            done(
              hasValidationError
                ? {
                    ok: false,
                    reason: "validation_failed",
                    errorMessage: "Ripristino acquisti non riuscito",
                  }
                : { ok: true, reason: "restored" },
            );
          },
        });
      });
    } catch (err: any) {
      console.error("[IAP] Restore error:", err);
      setState((s) => ({ ...s, error: err.message || "Errore nel ripristino", restoring: false }));
      return { ok: false, reason: "exception", errorMessage: err?.message };
    }
  }, [platform, userId]);

  return {
    ...state,
    purchase,
    restorePurchases,
    subscriptionProducts: SUBSCRIPTION_PRODUCTS,
  };
};
