import type { MouseEvent } from "react";

export const GOOGLE_PLAY_PACKAGE_ID = "com.wnapp.id1771341379219";
export const GOOGLE_PLAY_URL = `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_PACKAGE_ID}`;
export const GOOGLE_PLAY_INTENT_URL = `intent://details?id=${GOOGLE_PLAY_PACKAGE_ID}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(GOOGLE_PLAY_URL)};end`;

const isAndroidDevice = () =>
  typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");

export const openGooglePlay = (event?: MouseEvent<HTMLAnchorElement>) => {
  event?.preventDefault();

  if (typeof window === "undefined") return;

  const destination = isAndroidDevice() ? GOOGLE_PLAY_INTENT_URL : GOOGLE_PLAY_URL;

  try {
    (window.top ?? window).location.href = destination;
  } catch {
    window.location.href = destination;
  }
};