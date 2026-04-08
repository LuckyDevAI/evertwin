// Filtra contenuti in base alla piattaforma
// Usa la logica di rilevamento nativo già presente nel progetto

import { isNativeApp } from "@/hooks/useIsNativeApp";

/** Mai mostrare contenuti Android dentro l'app iOS nativa */
export const shouldShowAndroidContent = (): boolean => {
  if (isNativeApp()) return false;
  return true;
};

/** Non mostrare guida PWA dentro l'app nativa (l'utente HA già l'app!) */
export const shouldShowPWAGuide = (): boolean => {
  return !isNativeApp();
};

/** Dentro l'app nativa, usa IAP nativo, non Stripe/web checkout */
export const shouldShowWebCheckout = (): boolean => {
  return !isNativeApp();
};
