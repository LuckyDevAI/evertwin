// Gestisce In-App Purchase via WebToNative bridge
// Adattato alla configurazione esistente del progetto Eterny

import { isNativeApp } from "@/hooks/useIsNativeApp";

// I product ID configurati in App Store Connect / Google Play Console
export const IAP_PRODUCTS = {
  ARGENTO: "eterny_argent",
  ORO: "eterny_oro",
  PLATINO: "eterny_platino",
  PALLADIO: "eterny_palladio",
  PLUTONIO: "eterny_plutonio",
  URANIO: "eterny_uranio",
} as const;

type ProductId = (typeof IAP_PRODUCTS)[keyof typeof IAP_PRODUCTS];

export interface IAPProduct {
  id: string;
  title: string;
  description: string;
  price: string;
  currency: string;
}

// Recupera il bridge nativo (WTN / w2n / WebToNative / nativeApp)
const getNativeBridge = (): any | null => {
  const bridge =
    (window as any).WTN ??
    (window as any).w2n ??
    (window as any).WebToNative ??
    (window as any).nativeApp;
  return bridge && typeof bridge === "object" ? bridge : null;
};

// Invia messaggio a WebToNative via messageHandlers (iOS)
const sendToNative = (action: string, data?: any): Promise<any> => {
  return new Promise((resolve, reject) => {
    const callbackId = `iap_${Date.now()}`;

    (window as any)[callbackId] = (response: any) => {
      delete (window as any)[callbackId];
      if (response.error) reject(new Error(response.error));
      else resolve(response);
    };

    if ((window as any).webkit?.messageHandlers?.webtonative) {
      (window as any).webkit.messageHandlers.webtonative.postMessage({
        action,
        data: { ...data, callbackId },
      });
    } else {
      reject(new Error("WebToNative bridge not available"));
    }
  });
};

// Recupera prodotti da App Store / Google Play
export const fetchProducts = async (): Promise<IAPProduct[]> => {
  if (!isNativeApp()) return [];
  try {
    const result = await sendToNative("getProducts", {
      productIds: Object.values(IAP_PRODUCTS),
    });
    return result.products || [];
  } catch (e) {
    console.error("IAP fetchProducts error:", e);
    return [];
  }
};

// Avvia acquisto
export const purchaseProduct = async (productId: ProductId): Promise<boolean> => {
  if (!isNativeApp()) {
    console.warn("purchaseProduct called outside native app");
    return false;
  }
  try {
    const result = await sendToNative("purchase", { productId });
    return result.success === true;
  } catch (e) {
    console.error("IAP purchase error:", e);
    return false;
  }
};

// Ripristina acquisti (obbligatorio per App Store)
export const restorePurchases = async (): Promise<string[]> => {
  if (!isNativeApp()) return [];
  try {
    const bridge = getNativeBridge();
    if (bridge?.getAllPurchases) {
      return new Promise((resolve) => {
        bridge.getAllPurchases({
          callback: (data: any) => {
            resolve(data?.restoredProducts || []);
          },
        });
      });
    }
    const result = await sendToNative("restorePurchases");
    return result.restoredProducts || [];
  } catch (e) {
    console.error("IAP restore error:", e);
    return [];
  }
};

// Verifica receipt lato server tramite Edge Function validate-purchase
export const verifyReceipt = async (receiptData: string, platform: "ios" | "android" = "ios"): Promise<boolean> => {
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      console.error("Receipt verification: no active session");
      return false;
    }
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/validate-purchase`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ receiptData, platform }),
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("Receipt verification failed:", response.status, result);
      return false;
    }
    return result.valid === true;
  } catch (e) {
    console.error("Receipt verification error:", e);
    return false;
  }
};
