// Helper condivisi per notifiche di sistema + suono fallback,
// usati da sveglie, promemoria, timer e Cucù quando l'app è in background.
import { recordNotification } from '@/lib/notificationBadges';

export async function ensureNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

export function showSystemNotification(
  title: string,
  body: string,
  opts: { tag?: string; icon?: string; requireInteraction?: boolean } = {}
): boolean {
  const tab = /timer/i.test(title) ? 'timer' : /promemoria/i.test(title) ? 'reminders' : /cucù/i.test(title) ? 'cuckoo' : 'alarms';
  recordNotification(`${opts.tag || title}:${new Date().toISOString().slice(0, 16)}`, tab);
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      icon: opts.icon || '/pwa-icon-192.png',
      tag: opts.tag,
      requireInteraction: opts.requireInteraction ?? false,
    });
    return true;
  } catch {
    return false;
  }
}

export function playBeep(frequency = 880, durationMs = 500): void {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const resumeAndPlay = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = frequency;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        try { osc.stop(); } catch {}
        try { ctx.close(); } catch {}
      }, durationMs);
    };
    if (ctx.state === 'suspended') {
      ctx.resume().then(resumeAndPlay).catch(resumeAndPlay);
    } else {
      resumeAndPlay();
    }
  } catch {}
}

export function vibrate(pattern: number | number[] = [200, 100, 200]): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {}
}
