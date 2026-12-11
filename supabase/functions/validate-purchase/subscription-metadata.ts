export function verifiedStoreMetadata(platform: "ios" | "android", data: {
  purchaseDate?: number; startTimeMillis?: string; environment?: string;
  offerType?: number; offerDiscountType?: string; paymentState?: number; purchaseType?: number;
}) {
  const test = platform === "ios" ? data.environment !== "Production" : data.purchaseType === 0;
  const trial = platform === "ios" ? data.offerDiscountType === "FREE_TRIAL" || data.offerType === 1 : data.paymentState === 2;
  const stamp = Number(platform === "ios" ? data.purchaseDate : data.startTimeMillis);
  const date = Number.isFinite(stamp) && stamp > 0 && stamp <= Date.now() ? new Date(stamp).toISOString() : null;
  return {
    source: `store_${platform === "ios" ? "apple" : "google"}${test ? "_test" : trial ? "_trial" : ""}`,
    // Google v3 startTimeMillis is the original activation, not a renewal payment date.
    paid_at: platform === "ios" && !test && !trial ? date : null,
    starts_at: date,
  };
}

export function existingSubscriptionMetadata(existing: {
  source: string; starts_at: string; expires_at: string; paid_at: string | null;
}, metadata: ReturnType<typeof verifiedStoreMetadata>, expiresAt: string) {
  const renewed = Date.parse(expiresAt) > Date.parse(existing.expires_at);
  const undocumented = existing.source === "unknown";
  return {
    source: renewed || undocumented ? metadata.source : existing.source,
    starts_at: renewed || undocumented ? metadata.starts_at || existing.starts_at : existing.starts_at,
    expires_at: renewed ? expiresAt : existing.expires_at,
    paid_at: renewed ? metadata.paid_at : existing.paid_at || metadata.paid_at,
  };
}