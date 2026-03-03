import { useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { App } from '@capacitor/app';
import { Share } from '@capacitor/share';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { toast } from 'sonner';

const isNative = Capacitor.isNativePlatform();

/**
 * Hook that initializes native Capacitor features when running on iOS/Android.
 * Provides haptic feedback, status bar styling, keyboard handling,
 * back-button handling, network monitoring, and share functionality.
 */
export function useNativeFeatures() {
  // ── Initialization ──
  useEffect(() => {
    if (!isNative) return;

    const init = async () => {
      // 1. Status bar: dark content for light bg, overlay mode
      try {
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setOverlaysWebView({ overlay: false });
      } catch { /* android may not support all options */ }

      // 2. Hide splash screen after app is ready
      try {
        await SplashScreen.hide({ fadeOutDuration: 300 });
      } catch { /* ignore */ }

      // 3. Keyboard: scroll to input, adjust resize
      try {
        Keyboard.addListener('keyboardWillShow', () => {
          document.body.classList.add('keyboard-open');
        });
        Keyboard.addListener('keyboardWillHide', () => {
          document.body.classList.remove('keyboard-open');
        });
      } catch { /* web fallback */ }

      // 4. Back button handling (Android)
      try {
        App.addListener('backButton', ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            App.minimizeApp();
          }
        });
      } catch { /* ignore */ }

      // 5. Network status monitoring
      try {
        Network.addListener('networkStatusChange', (status) => {
          if (!status.connected) {
            toast.error('Connessione di rete persa', {
              description: 'Alcune funzionalità potrebbero non essere disponibili',
              duration: 5000,
            });
          } else {
            toast.success('Connessione ripristinata');
          }
        });
      } catch { /* ignore */ }
    };

    init();

    return () => {
      if (isNative) {
        try { Keyboard.removeAllListeners(); } catch {}
        try { App.removeAllListeners(); } catch {}
        try { Network.removeAllListeners(); } catch {}
      }
    };
  }, []);

  // ── Haptic feedback helpers ──
  const hapticLight = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.impact({ style: ImpactStyle.Light }); } catch {}
  }, []);

  const hapticMedium = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch {}
  }, []);

  const hapticHeavy = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.impact({ style: ImpactStyle.Heavy }); } catch {}
  }, []);

  const hapticSuccess = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.notification({ type: NotificationType.Success }); } catch {}
  }, []);

  const hapticError = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.notification({ type: NotificationType.Error }); } catch {}
  }, []);

  const hapticSelection = useCallback(async () => {
    if (!isNative) return;
    try { await Haptics.selectionStart(); await Haptics.selectionChanged(); await Haptics.selectionEnd(); } catch {}
  }, []);

  // ── Share ──
  const shareContent = useCallback(async (opts: { title: string; text?: string; url?: string }) => {
    if (!isNative) {
      // Web fallback
      if (navigator.share) {
        await navigator.share(opts);
      }
      return;
    }
    try {
      await Share.share(opts);
    } catch { /* user cancelled */ }
  }, []);

  return {
    isNative,
    hapticLight,
    hapticMedium,
    hapticHeavy,
    hapticSuccess,
    hapticError,
    hapticSelection,
    shareContent,
  };
}
