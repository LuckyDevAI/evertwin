/** One-time Capacitor shell setup: status bar, splash, Android back button. No-op on web/WTN. */
import { isCapacitorNative, getCapacitorPlatform } from "@/lib/nativePlatform";

let started = false;

export async function initCapacitorShell(): Promise<void> {
  if (started || !isCapacitorNative()) return;
  started = true;
  try { (await import("@/lib/capacitorLinks")).installCapacitorLinks(); } catch {}
  try { await (await import("@/lib/androidOAuth")).installAndroidOAuthListener(); } catch {}
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Dark });
    if (getCapacitorPlatform() === "android") {
      await StatusBar.setBackgroundColor({ color: "#0F172A" });
    }
  } catch {}
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide();
  } catch {}
  try {
    const { App } = await import("@capacitor/app");
    App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else App.minimizeApp();
    });
  } catch {}
}
