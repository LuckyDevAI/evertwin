/**
 * Detects whether the app is running inside a WebToNative wrapper.
 * Checks: UA string "WebToNative", JS bridge objects, iOS standalone mode,
 * display-mode standalone, or referrer from app stores / native shells.
 */
import { useEffect, useState } from "react";
import { isCapacitorNative } from "@/lib/nativePlatform";

function detectNativeApp(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  if (isCapacitorNative()) return true;

  // Debug override via ?native=true
  if (new URLSearchParams(window.location.search).get('native') === 'true') return true;

  // Persisted native flag (set once, survives page reloads)
  if (localStorage.getItem('eterny_is_native') === '1') return true;

  const ua = navigator.userAgent || '';

  // WebToNative injection check (iOS messageHandlers + JS bridge)
  // On iPadOS 26 the UA may include "Safari", so the bridge presence is the
  // most reliable signal that we're inside a WebToNative wrapper.
  const webkitHandlers = (window as any).webkit?.messageHandlers;
  const hasWebToNative =
    webkitHandlers?.webToNativeInterface !== undefined ||
    webkitHandlers?.webtonative !== undefined ||
    webkitHandlers?.WebToNative !== undefined ||
    webkitHandlers?.nativeApp !== undefined ||
    webkitHandlers?.w2n !== undefined ||
    (window as any).WebToNative !== undefined ||
    (window as any).w2n !== undefined ||
    (window as any).nativeApp !== undefined;

  if (hasWebToNative) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // iOS WebView: has AppleWebKit but NOT "Safari" in UA (legacy iOS <26)
  if (/(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua)) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // Direct WebToNative UA string
  if (/WebToNative/i.test(ua)) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // iOS standalone (added to home screen or wrapped in native shell)
  if ((navigator as any).standalone === true) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // Android WebView detection
  if (/\bwv\b|Android.*Version\/|; wv\)/i.test(ua)) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // Android / general standalone display-mode (PWA installed or TWA)
  if (window.matchMedia?.('(display-mode: standalone)')?.matches) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  // Android TWA detection
  if (document.referrer.includes('android-app://')) {
    localStorage.setItem('eterny_is_native', '1');
    return true;
  }

  return false;
}

export const useIsNativeApp = (): boolean => {
  const [isNative, setIsNative] = useState<boolean>(() => detectNativeApp());

  useEffect(() => {
    if (isNative) return;

    let attempts = 0;
    const maxAttempts = 20;

    const check = () => {
      const detected = detectNativeApp();
      if (detected) {
        setIsNative(true);
        return true;
      }
      return false;
    };

    check();

    const interval = window.setInterval(() => {
      attempts += 1;
      if (check() || attempts >= maxAttempts) {
        window.clearInterval(interval);
      }
    }, 500);

    const recheck = () => {
      if (check()) {
        window.clearInterval(interval);
      }
    };

    window.addEventListener('focus', recheck);
    window.addEventListener('pageshow', recheck);
    document.addEventListener('visibilitychange', recheck);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', recheck);
      window.removeEventListener('pageshow', recheck);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [isNative]);

  return isNative;
};

/** Standalone helper (non-hook) for use outside React components */
export const isNativeApp = (): boolean => detectNativeApp();

/** Detect if running on iOS/iPadOS */
export const isIOSDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

/** Hook: true when running inside a native iOS wrapper */
export const useIsNativeIOS = (): boolean => {
  const isNative = useIsNativeApp();
  return isNative && isIOSDevice();
};

/** Detect if running on Android */
export const isAndroidDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
};

/** Hook: true when running inside a native Android wrapper */
export const useIsNativeAndroid = (): boolean => {
  const isNative = useIsNativeApp();
  return isNative && isAndroidDevice();
};
