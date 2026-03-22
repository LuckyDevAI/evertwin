import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

// Product IDs - must match App Store Connect / Google Play Console
const SUBSCRIPTION_PRODUCTS = [
  { id: "eterny_argento", plan: "argento", label: "ARGENTO", storageGb: 5, priceYearly: 10 },
  { id: "eterny_oro", plan: "oro", label: "ORO", storageGb: 15, priceYearly: 20 },
  { id: "eterny_platino", plan: "platino", label: "PLATINO", storageGb: 30, priceYearly: 30 },
  { id: "eterny_palladio", plan: "palladio", label: "PALLADIO", storageGb: 70, priceYearly: 50 },
  { id: "eterny_plutonio", plan: "plutonio", label: "PLUTONIO", storageGb: 120, priceYearly: 70 },
  { id: "eterny_uranio", plan: "uranio", label: "URANIO", storageGb: 200, priceYearly: 100 },
];

export type IAPProduct = {
  id: string;
  plan: string;
  label: string;
  storageGb: number;
  priceYearly: number;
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

const detectPlatform = (): "android" | "ios" | "web" => {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) return "android";
  if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ipod")) return "ios";
  return "web";
};

/** Check if WebToNative IAP bridge is available */
const hasWTNBridge = (): boolean => {
  return !!(window as any).WTN?.inAppPurchase;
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
        error: "In-app purchases are only available on mobile devices",
      }));
      return;
    }

    // Wait a moment for the bridge to be available
    const checkBridge = () => {
      if (hasWTNBridge()) {
        console.log("[IAP] WebToNative bridge detected");
        setState((s) => ({ ...s, ready: true, loading: false }));
      } else {
        console.warn("[IAP] WebToNative bridge not found, retrying...");
        // Retry up to 3 seconds
        setTimeout(() => {
          if (hasWTNBridge()) {
            setState((s) => ({ ...s, ready: true, loading: false }));
          } else {
            console.error("[IAP] WebToNative bridge not available after timeout");
            setState((s) => ({
              ...s,
              loading: false,
              ready: false,
              error: "Store non disponibile. Riprova più tardi.",
            }));
          }
        }, 3000);
      }
    };

    // Check immediately or after a short delay
    if (document.readyState === "complete") {
      checkBridge();
    } else {
      window.addEventListener("load", checkBridge, { once: true });
    }
  }, [platform]);

  const purchase = useCallback(
    async (productId: string) => {
      const WTN = (window as any).WTN;
      if (!WTN?.inAppPurchase) {
        setState((s) => ({ ...s, error: "Store non disponibile" }));
        return;
      }

      setState((s) => ({ ...s, purchasing: productId, error: null }));

      try {
        const product = SUBSCRIPTION_PRODUCTS.find((p) => p.id === productId);
        if (!product) {
          setState((s) => ({ ...s, purchasing: null, error: "Prodotto non trovato" }));
          return;
        }

        const purchaseParams: any = {
          productId,
          callback: async (data: any) => {
            console.log("[IAP] Purchase callback:", data);

            if (data.isSuccess) {
              // Validate receipt on server
              try {
                const { error: valError } = await supabase.functions.invoke("validate-purchase", {
                  body: {
                    platform,
                    productId,
                    receipt: data.receiptData,
                    transactionId: data.transactionId || data.orderId,
                  },
                });

                if (valError) {
                  console.error("[IAP] Validation error:", valError);
                  setState((s) => ({ ...s, error: "Validazione acquisto fallita", purchasing: null }));
                } else {
                  // Refresh subscription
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
                }
              } catch (err: any) {
                console.error("[IAP] Validation exception:", err);
                setState((s) => ({ ...s, error: "Errore nella validazione", purchasing: null }));
              }
            } else {
              console.warn("[IAP] Purchase not successful:", data);
              setState((s) => ({
                ...s,
                purchasing: null,
                error: data.error || "Acquisto annullato",
              }));
            }
          },
        };

        // Android requires productType and isConsumable
        if (platform === "android") {
          purchaseParams.productType = "SUBS";
          purchaseParams.isConsumable = false;
        }

        WTN.inAppPurchase(purchaseParams);
      } catch (err: any) {
        console.error("[IAP] Purchase error:", err);
        setState((s) => ({
          ...s,
          error: err.message || "Errore nell'acquisto",
          purchasing: null,
        }));
      }
    },
    [platform, userId],
  );

  const restorePurchases = useCallback(async () => {
    const WTN = (window as any).WTN;
    if (!WTN?.getAllPurchases) {
      setState((s) => ({ ...s, error: "Ripristino non disponibile" }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    try {
      WTN.getAllPurchases({
        callback: async (data: any) => {
          console.log("[IAP] Restore callback:", data);
          if (data.receiptData) {
            // Validate each restored purchase
            await supabase.functions.invoke("validate-purchase", {
              body: {
                platform,
                receipt: data.receiptData,
                restore: true,
              },
            });

            // Refresh subscription
            if (userId) {
              const { data: sub } = await supabase
                .from("subscriptions")
                .select("plan, is_active")
                .eq("user_id", userId)
                .eq("is_active", true)
                .maybeSingle();
              if (sub) {
                setState((s) => ({ ...s, currentPlan: sub.plan, loading: false }));
                return;
              }
            }
          }
          setState((s) => ({ ...s, loading: false }));
        },
      });
    } catch (err: any) {
      console.error("[IAP] Restore error:", err);
      setState((s) => ({ ...s, error: err.message || "Errore nel ripristino", loading: false }));
    }
  }, [platform, userId]);

  return {
    ...state,
    purchase,
    restorePurchases,
    subscriptionProducts: SUBSCRIPTION_PRODUCTS,
  };
};
