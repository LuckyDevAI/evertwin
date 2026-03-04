/**
 * Detects whether the app is running inside a WebToNative wrapper.
 * Returns true when the User Agent contains "WebToNative".
 */
export const useIsNativeApp = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /WebToNative/i.test(navigator.userAgent);
};

/** Standalone helper (non-hook) for use outside React components */
export const isNativeApp = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /WebToNative/i.test(navigator.userAgent);
};
