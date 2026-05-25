/**
 * AI consent gate — Apple Guidelines 5.1.1(i) / 5.1.2(i)
 *
 * Before any user content is sent to a third-party AI provider
 * (Google Gemini / OpenAI via the Lovable AI Gateway) the user must
 * give explicit, informed consent. The choice is persisted in
 * localStorage. Components calling AI features should await
 * `ensureAIConsent()` and abort if it returns false.
 */

export const AI_CONSENT_KEY = "eterny_ai_consent_v1";

export type AIConsentState = "granted" | "denied" | "unset";

export function getAIConsent(): AIConsentState {
  if (typeof window === "undefined") return "unset";
  const v = localStorage.getItem(AI_CONSENT_KEY);
  if (v === "1") return "granted";
  if (v === "0") return "denied";
  return "unset";
}

export function setAIConsent(granted: boolean) {
  localStorage.setItem(AI_CONSENT_KEY, granted ? "1" : "0");
  window.dispatchEvent(new CustomEvent("eterny:ai-consent-changed", { detail: granted }));
}

/**
 * Returns a promise that resolves to true when the user has granted
 * AI consent, false otherwise. If consent is unset, fires an event
 * that the global `AIConsentDialog` listens to and shows the modal.
 */
export function ensureAIConsent(): Promise<boolean> {
  const current = getAIConsent();
  if (current === "granted") return Promise.resolve(true);

  // If unset OR previously denied, re-open the consent dialog so the user
  // always has a clear path to enable AI features (Apple App Review).
  return new Promise<boolean>((resolve) => {
    const onChanged = (e: Event) => {
      window.removeEventListener("eterny:ai-consent-changed", onChanged);
      resolve(!!(e as CustomEvent<boolean>).detail);
    };
    window.addEventListener("eterny:ai-consent-changed", onChanged);
    window.dispatchEvent(new CustomEvent("eterny:ai-consent-request"));
  });
}
