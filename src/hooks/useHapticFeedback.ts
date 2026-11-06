import { useCallback } from "react";
import { isNativeApp } from "@/hooks/useIsNativeApp";
import { isCapacitorNative } from "@/lib/nativePlatform";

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

async function capacitorHaptic(style: HapticStyle): Promise<void> {
  const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
  if (style === "selection") return Haptics.selectionChanged();
  if (style === "success") return Haptics.notification({ type: NotificationType.Success });
  if (style === "warning") return Haptics.notification({ type: NotificationType.Warning });
  if (style === "error") return Haptics.notification({ type: NotificationType.Error });
  const impact = style === "heavy" ? ImpactStyle.Heavy : style === "medium" ? ImpactStyle.Medium : ImpactStyle.Light;
  return Haptics.impact({ style: impact });
}

/** Standalone helper (non-hook) */
export const haptic = (style: HapticStyle = "light") => {
  if (!isNativeApp()) return;
  if (isCapacitorNative()) {
    void capacitorHaptic(style).catch(() => {});
    return;
  }
  try {
    const wtn = (window as any).WTN || (window as any).w2n || (window as any).WebToNative;
    if (wtn?.haptic) { wtn.haptic(style); return; }
  } catch {}
  if (navigator.vibrate) navigator.vibrate(VIBRATION_MAP[style] ?? 10);
};

/**
 * Provides haptic/vibration feedback for native-like interactions.
 * Capacitor plugin first, then WebToNative bridge, then Vibration API.
 */
export const useHapticFeedback = () => {
  const triggerHaptic = useCallback((style: HapticStyle = "light") => haptic(style), []);
  return { triggerHaptic };
};
