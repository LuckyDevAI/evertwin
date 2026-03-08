/**
 * Detects whether the app is running inside a WebToNative wrapper.
 * Checks: UA string "WebToNative", iOS standalone mode, or display-mode standalone.
 */
function detectNativeApp(): boolean {
  if (typeof navigator === 'undefined') return false;
  // Direct WebToNative UA check
  if (/WebToNative/i.test(navigator.userAgent)) return true;
  // iOS standalone (added to home screen or wrapped in native shell)
  if ((navigator as any).standalone === true) return true;
  // Android / general standalone display-mode
  if (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
  return false;
}

export const useIsNativeApp = (): boolean => detectNativeApp();

/** Standalone helper (non-hook) for use outside React components */
export const isNativeApp = (): boolean => detectNativeApp();
