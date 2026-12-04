/** Account access is separate from store-managed billing offers. */
export const FREE_TRIAL_DAYS = 7;
export const RETIRED_PRODUCT_ID = "eterny_argent";

export function isAvailableForNewPurchase(productId: string): boolean {
  return productId !== RETIRED_PRODUCT_ID;
}

export function isFreeAccess(plan: string | undefined): boolean {
  return plan === "free";
}

/** Use recorded expiry so existing ten-day trials are never shortened. */
export function freeTrialTimeLeft(createdAt: string, expiresAt: string | null, now = Date.now()) {
  const expiry = expiresAt
    ? new Date(expiresAt).getTime()
    : new Date(createdAt).getTime() + FREE_TRIAL_DAYS * 86400000;
  const remaining = expiry - now;
  return { active: remaining > 0, daysLeft: Math.max(0, Math.ceil(remaining / 86400000)) };
}