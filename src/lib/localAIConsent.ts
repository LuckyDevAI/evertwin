/**
 * Local AI download consent — separate from cloud AI consent.
 * The user must acknowledge what is being downloaded, from where,
 * and the resource cost (bandwidth/disk/RAM/GPU) before the first
 * WebLLM model download starts.
 */
export const LOCAL_AI_CONSENT_KEY = "eterny_local_ai_consent_v1";

export function hasLocalAIConsent(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(LOCAL_AI_CONSENT_KEY) === "1";
}

export function setLocalAIConsent(granted: boolean) {
  localStorage.setItem(LOCAL_AI_CONSENT_KEY, granted ? "1" : "0");
}
