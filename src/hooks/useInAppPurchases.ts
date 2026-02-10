import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

// Product IDs - must match what you configure in Google Play Console / App Store Connect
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

export const useInAppPurchases = (userId?: string) => {
  const [state, setState] = useState<IAPState>({
    ready: false,
    products: SUBSCRIPTION_PRODUCTS.map((p) => ({
      ...p,
      canPurchase: false,
      owned: false,
    })),
    loading: true,
    purchasing: null,
    error: null,
    currentPlan: null,
    platform: detectPlatform(),
  });

  const storeRef = useRef<any>(null);
  const initializedRef = useRef(false);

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

  // Initialize the store
  useEffect(() => {
    if (initializedRef.current) return;
    if (state.platform === "web") {
      setState((s) => ({ ...s, loading: false, error: "In-app purchases are only available on mobile devices" }));
      return;
    }

    const initStore = async () => {
      try {
        // Dynamic import for cordova-plugin-purchase
        const CdvPurchase = (window as any).CdvPurchase;
        if (!CdvPurchase) {
          setState((s) => ({ ...s, loading: false, error: "Store plugin not available" }));
          return;
        }

        const { store, ProductType, Platform } = CdvPurchase;
        storeRef.current = store;

        store.verbosity = 4; // Debug level

        // Register all subscription products
        const platformId = state.platform === "android" ? Platform.GOOGLE_PLAY : Platform.APPLE_APPSTORE;

        SUBSCRIPTION_PRODUCTS.forEach((product) => {
          store.register([
            {
              id: product.id,
              type: ProductType.PAID_SUBSCRIPTION,
              platform: platformId,
            },
          ]);
        });

        // Listen for product updates
        store.when().productUpdated(() => {
          updateProducts(store);
        });

        // Listen for approved transactions - validate on server
        store.when().approved(async (transaction: any) => {
          console.log("Transaction approved:", transaction);
          await validateReceipt(transaction);
          transaction.finish();
        });

        // Listen for verification
        store.when().verified((receipt: any) => {
          console.log("Receipt verified:", receipt);
          receipt.finish();
        });

        // Handle errors
        store.error((err: any) => {
          console.error("Store error:", err);
          setState((s) => ({ ...s, error: err.message || "Store error", purchasing: null }));
        });

        // Initialize
        await store.initialize([platformId]);

        initializedRef.current = true;
        setState((s) => ({ ...s, ready: true, loading: false }));
        updateProducts(store);
      } catch (err: any) {
        console.error("IAP init error:", err);
        setState((s) => ({ ...s, loading: false, error: err.message || "Failed to initialize store" }));
      }
    };

    // Wait for deviceready if in Capacitor
    if ((window as any).Capacitor) {
      document.addEventListener("deviceready", initStore, { once: true });
      // Also try after a timeout in case deviceready already fired
      setTimeout(initStore, 2000);
    } else {
      setState((s) => ({ ...s, loading: false }));
    }
  }, [state.platform]);

  const updateProducts = (store: any) => {
    setState((prev) => ({
      ...prev,
      products: SUBSCRIPTION_PRODUCTS.map((p) => {
        const storeProduct = store.get(p.id);
        return {
          ...p,
          storePrice: storeProduct?.pricing?.price || `€${p.priceYearly}`,
          canPurchase: storeProduct?.canPurchase ?? false,
          owned: storeProduct?.owned ?? false,
        };
      }),
    }));
  };

  const validateReceipt = async (transaction: any) => {
    try {
      const receipt = {
        platform: state.platform,
        productId: transaction.products?.[0]?.id || transaction.productId,
        transactionId: transaction.transactionId,
        receipt: transaction.nativePurchase || transaction,
      };

      const { data, error } = await supabase.functions.invoke("validate-purchase", {
        body: receipt,
      });

      if (error) {
        console.error("Receipt validation failed:", error);
        setState((s) => ({ ...s, error: "Validazione acquisto fallita" }));
      } else {
        console.log("Receipt validated:", data);
        // Refresh subscription status
        if (userId) {
          const { data: sub } = await supabase
            .from("subscriptions")
            .select("plan, is_active")
            .eq("user_id", userId)
            .eq("is_active", true)
            .maybeSingle();
          if (sub) {
            setState((s) => ({ ...s, currentPlan: sub.plan }));
          }
        }
      }
    } catch (err: any) {
      console.error("Receipt validation error:", err);
    }
    setState((s) => ({ ...s, purchasing: null }));
  };

  const purchase = useCallback(
    async (productId: string) => {
      if (!storeRef.current) return;
      setState((s) => ({ ...s, purchasing: productId, error: null }));

      try {
        const offer = storeRef.current.get(productId)?.getOffer();
        if (offer) {
          await offer.order();
        } else {
          setState((s) => ({ ...s, error: "Prodotto non disponibile", purchasing: null }));
        }
      } catch (err: any) {
        console.error("Purchase error:", err);
        setState((s) => ({ ...s, error: err.message || "Errore nell'acquisto", purchasing: null }));
      }
    },
    []
  );

  const restorePurchases = useCallback(async () => {
    if (!storeRef.current) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await storeRef.current.restorePurchases();
    } catch (err: any) {
      setState((s) => ({ ...s, error: err.message || "Errore nel ripristino" }));
    }
    setState((s) => ({ ...s, loading: false }));
  }, []);

  return {
    ...state,
    purchase,
    restorePurchases,
    subscriptionProducts: SUBSCRIPTION_PRODUCTS,
  };
};
