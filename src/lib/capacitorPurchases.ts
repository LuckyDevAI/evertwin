/**
 * Capacitor Google Play Billing shim with the same callback shape as the
 * WebToNative IAP bridge, so useInAppPurchases keeps one purchase/restore flow
 * and the server still validates every purchase token.
 */
type Cb = (data: any) => void;

async function plugin() {
  return import("@capgo/native-purchases");
}

export const capacitorPurchaseBridge = {
  inAppPurchase(params: { productId: string; productType?: "INAPP" | "SUBS"; accountToken?: string; callback: Cb }) {
    void (async () => {
      try {
        const { NativePurchases, PURCHASE_TYPE } = await plugin();
        const isSub = params.productType !== "INAPP";
        const productType = isSub ? PURCHASE_TYPE.SUBS : PURCHASE_TYPE.INAPP;
        let planIdentifier: string | undefined;
        if (isSub) {
          // Android subscriptions need the base plan ID: identifier is the base plan.
          const { products } = await NativePurchases.getProducts({ productIdentifiers: [params.productId], productType });
          planIdentifier = products.find((p) => p.planIdentifier === params.productId || !p.planIdentifier)?.identifier ?? products[0]?.identifier;
          if (!planIdentifier) {
            params.callback({ isSuccess: false, errorMessage: "Prodotto non trovato su Google Play" });
            return;
          }
        }
        const tx = await NativePurchases.purchaseProduct({
          productIdentifier: params.productId,
          planIdentifier,
          productType,
          appAccountToken: params.accountToken?.slice(0, 64),
          isConsumable: false,
        });
        params.callback({
          isSuccess: true,
          productId: params.productId,
          purchaseToken: tx.purchaseToken,
          orderId: tx.orderId,
          transactionId: tx.purchaseToken ?? tx.transactionId,
        });
      } catch (e: any) {
        const msg = String(e?.message ?? e ?? "");
        params.callback({
          isSuccess: false,
          isCancelled: /cancel/i.test(msg),
          errorCode: e?.code,
          errorMessage: msg || "Errore Google Play",
        });
      }
    })();
  },
  getAllPurchases(params: { callback: Cb }) {
    void (async () => {
      try {
        const { NativePurchases } = await plugin();
        const { purchases } = await NativePurchases.getPurchases();
        params.callback({
          purchases: (purchases ?? []).map((p: any) => ({
            productId: p.productIdentifier,
            purchaseToken: p.purchaseToken ?? p.transactionId,
          })),
        });
      } catch {
        params.callback({ purchases: [] });
      }
    })();
  },
};
