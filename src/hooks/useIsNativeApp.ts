/**
 * Detects whether the app is running inside a WebToNative wrapper.
 * Checks: UA string "WebToNative", iOS standalone mode, or display-mode standalone.
 */
function detectNativeApp(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  // Debug override via ?native=true
  if (new URLSearchParams(window.location.search).get('native') === 'true') return true;
  // Direct WebToNative UA check
  if (/WebToNative/i.test(navigator.userAgent)) return true;
  // iOS standalone (added to home screen or wrapped in native shell)
  if ((navigator as any).standalone === true) return true;
  // Android / general standalone display-mode
  if (window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
  return false;
}

export const useIsNativeApp = (): boolean => detectNativeApp();

/** Standalone helper (non-hook) for use outside React components */
export const isNativeApp = (): boolean => detectNativeApp();
