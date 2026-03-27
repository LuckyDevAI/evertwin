import { useCallback } from "react";
import { isNativeApp } from "@/hooks/useIsNativeApp";

type HapticStyle = "light" | "medium" | "heavy" | "selection" | "success" | "warning" | "error";

const VIBRATION_MAP: Record<HapticStyle, number | number[]> = {
  light: 10,
  medium: 20,
  heavy: 40,
  selection: 5,
  success: [10, 30, 10],
  warning: [20, 40, 20],
  error: [40, 30, 40, 30, 40],
};

/**
 * Provides haptic/vibration feedback for native-like interactions.
 * Falls back to navigator.vibrate when available.
 */
export const useHapticFeedback = () => {
  const triggerHaptic = useCallback((style: HapticStyle = "light") => {
    if (!isNativeApp()) return;

    // Try WebToNative haptic bridge first
    try {
      const wtn = (window as any).WTN || (window as any).w2n || (window as any).WebToNative;
      if (wtn?.haptic) {
        wtn.haptic(style);
        return;
      }
    } catch {}

    // Fallback to Vibration API
    if (navigator.vibrate) {
      navigator.vibrate(VIBRATION_MAP[style] ?? 10);
    }
  }, []);

  return { triggerHaptic };
};

/** Standalone helper (non-hook) */
export const haptic = (style: HapticStyle = "light") => {
  if (!isNativeApp()) return;
  try {
    const wtn = (window as any).WTN || (window as any).w2n || (window as any).WebToNative;
    if (wtn?.haptic) { wtn.haptic(style); return; }
  } catch {}
  if (navigator.vibrate) navigator.vibrate(VIBRATION_MAP[style] ?? 10);
};
