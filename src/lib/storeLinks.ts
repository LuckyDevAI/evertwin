import type { MouseEvent } from "react";

const withDefaultBrowser = (url: string) => {
  const separator = url.includes("?") ? "&" : "?";
  return url.includes("loadIn=defaultBrowser") ? url : `${url}${separator}loadIn=defaultBrowser`;
};

export const GOOGLE_PLAY_PACKAGE_ID = "com.wnapp.id1771341379219";
export const GOOGLE_PLAY_URL = `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_PACKAGE_ID}`;
export const GOOGLE_PLAY_INTENT_URL = `intent://details?id=${GOOGLE_PLAY_PACKAGE_ID}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(GOOGLE_PLAY_URL)};end`;
export const APP_STORE_SEARCH_TERM = "Gemello AGI";
export const APP_STORE_APP_ID = "6759787229";
export const APP_STORE_URL = `https://apps.apple.com/it/app/gemello-3ai/id${APP_STORE_APP_ID}`;
export const GOOGLE_PLAY_EXTERNAL_URL = withDefaultBrowser(GOOGLE_PLAY_URL);
export const APP_STORE_EXTERNAL_URL = withDefaultBrowser(APP_STORE_URL);

const isAndroidDevice = () =>
  typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");

const isIOSDevice = () =>
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/i.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

const isNativeWebView = () => {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;

  const webkitHandlers = (window as any).webkit?.messageHandlers;
  return Boolean(
    localStorage.getItem("eterny_is_native") === "1" ||
      webkitHandlers?.webtonative ||
      webkitHandlers?.WebToNative ||
      webkitHandlers?.nativeApp ||
      webkitHandlers?.w2n ||
      (window as any).WTN ||
      (window as any).w2n ||
      (window as any).WebToNative ||
      (window as any).nativeApp ||
      /WebToNative|\bwv\b|Android.*Version\/|; wv\)/i.test(navigator.userAgent || "")
  );
};

const openStoreLink = (event: MouseEvent<HTMLAnchorElement> | undefined, url: string, androidIntentUrl?: string) => {
  if (typeof window === "undefined") return;

  const externalUrl = withDefaultBrowser(url);
  const nativeWebView = isNativeWebView();
  const iOS = isIOSDevice();

  // iOS native WebView (WebToNative): target="_blank" is unreliable / blocked.
  // Force an in-page navigation with the loadIn=defaultBrowser hint that WTN
  // intercepts to open Safari instead of the embedded WebView.
  if (nativeWebView && iOS) {
    event?.preventDefault();
    let opened: Window | null = null;
    try {
      opened = window.open(externalUrl, "_blank", "noopener,noreferrer");
    } catch {
      opened = null;
    }
    if (!opened) {
      // Some WTN iOS builds block window.open: fall back to top-level navigation
      // which the bridge intercepts thanks to loadIn=defaultBrowser.
      window.setTimeout(() => {
        if (!document.hidden) window.location.href = externalUrl;
      }, 50);
    }
    return;
  }

  // Android native WebView: same reasoning, prefer intent:// to hop to the Play app.
  if (nativeWebView && isAndroidDevice()) {
    event?.preventDefault();
    if (androidIntentUrl) {
      window.location.href = androidIntentUrl;
      window.setTimeout(() => {
        if (!document.hidden) window.location.href = externalUrl;
      }, 900);
    } else {
      window.location.href = externalUrl;
    }
    return;
  }

  // Real <a target="_blank"> click in a regular browser: let it through.
  if (event) return;

  // Programmatic call (no event): open in a new tab, fall back to same tab.
  try {
    const opened = window.open(externalUrl, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = externalUrl;
  } catch {
    window.location.href = externalUrl;
  }
};

export const openGooglePlay = (event?: MouseEvent<HTMLAnchorElement>) => {
  openStoreLink(event, GOOGLE_PLAY_URL, GOOGLE_PLAY_INTENT_URL);
};

export const openAppStore = (event?: MouseEvent<HTMLAnchorElement>) => {
  openStoreLink(event, APP_STORE_URL);
};