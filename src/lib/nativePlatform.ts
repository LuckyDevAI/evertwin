/**
 * Shared native-shell adapter: tells callers whether the page runs inside
 * Capacitor, WebToNative or a plain browser. WebToNative branches stay intact.
 */
import { Capacitor } from "@capacitor/core";

export type NativeShell = "capacitor" | "wtn" | "web";

export function isCapacitorNative(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getCapacitorPlatform(): "android" | "ios" | "web" {
  try {
    const p = Capacitor.getPlatform();
    return p === "android" || p === "ios" ? p : "web";
  } catch {
    return "web";
  }
}

export function hasWtnBridge(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as any;
  const h = w.webkit?.messageHandlers;
  return Boolean(
    w.WTN || w.WebToNative || w.w2n || w.nativeApp ||
    h?.webToNativeInterface || h?.webtonative || h?.WebToNative || h?.w2n || h?.nativeApp,
  );
}

export function getNativeShell(): NativeShell {
  if (isCapacitorNative()) return "capacitor";
  if (hasWtnBridge()) return "wtn";
  return "web";
}
