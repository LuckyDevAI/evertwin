import type { MouseEvent } from "react";

const withDefaultBrowser = (url: string) => {
  const separator = url.includes("?") ? "&" : "?";
  return url.includes("loadIn=defaultBrowser") ? url : `${url}${separator}loadIn=defaultBrowser`;
};

export const GOOGLE_PLAY_PACKAGE_ID = "com.wnapp.id1771341379219";
export const GOOGLE_PLAY_URL = `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_PACKAGE_ID}`;
export const GOOGLE_PLAY_INTENT_URL = `intent://details?id=${GOOGLE_PLAY_PACKAGE_ID}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(GOOGLE_PLAY_URL)};end`;
export const APP_STORE_SEARCH_TERM = "Gemello 3AI";
export const APP_STORE_URL = `https://apps.apple.com/it/search?term=${encodeURIComponent(APP_STORE_SEARCH_TERM)}`;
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

  // If the user clicked a real <a>, do not intercept it: native browser/WebView
  // handling of href+target is the most reliable path. Interception was causing
  // direct taps to fail while "open in another tab" worked.
  if (event) return;

  if (isNativeWebView()) {
    window.location.href = externalUrl;
    return;
  }

  if (androidIntentUrl && isAndroidDevice()) {
    window.location.href = androidIntentUrl;
    window.setTimeout(() => {
      if (!document.hidden) window.location.href = externalUrl;
    }, 900);
    return;
  }

  if (!event) {
    try {
      const opened = window.open(externalUrl, "_blank", "noopener,noreferrer");
      if (!opened) window.location.href = externalUrl;
    } catch {
      window.location.href = externalUrl;
    }
  }
};

export const openGooglePlay = (event?: MouseEvent<HTMLAnchorElement>) => {
  openStoreLink(event, GOOGLE_PLAY_URL, GOOGLE_PLAY_INTENT_URL);
};

export const openAppStore = (event?: MouseEvent<HTMLAnchorElement>) => {
  openStoreLink(event, APP_STORE_URL);
};