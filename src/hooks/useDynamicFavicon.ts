import { useEffect } from 'react';

/**
 * Keep the app logo on browser/home-screen icons, preserving unread badges.
 * Personal profile photos must not replace the shared brand identity.
 */
export function useDynamicFavicon() {
  useEffect(() => {
    const baseIcon = '/favicon.png';
    let badgeCount = 0;
    let renderVersion = 0;
    const drawBadge = () => {
      const version = ++renderVersion;
      const favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!favicon) return;
      if (!badgeCount) { favicon.href = baseIcon; return; }
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (version !== renderVersion) return;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 64;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(image, 0, 0, 64, 64);
          const tokens = getComputedStyle(document.documentElement);
          ctx.fillStyle = `hsl(${tokens.getPropertyValue('--vivid-red')})`;
          ctx.beginPath(); ctx.arc(46, 18, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `hsl(${tokens.getPropertyValue('--notification-badge-foreground')})`;
          ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(badgeCount > 99 ? '99+' : String(badgeCount), 46, 19);
          favicon.href = canvas.toDataURL('image/png');
        } catch { /* Retain the app icon if canvas drawing is unavailable. */ }
      };
      image.onerror = () => { if (version === renderVersion) favicon.href = baseIcon; };
      image.src = baseIcon;
    };
    const onBadge = (event: Event) => {
      badgeCount = Number((event as CustomEvent<number>).detail) || 0;
      drawBadge();
    };
    window.addEventListener('gemello:badge-total', onBadge);
    let favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!favicon) {
      favicon = document.createElement('link');
      favicon.rel = 'icon';
      document.head.appendChild(favicon);
    }
    favicon.type = 'image/png';
    favicon.href = baseIcon;
    let apple = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    if (!apple) {
      apple = document.createElement('link');
      apple.rel = 'apple-touch-icon';
      document.head.appendChild(apple);
    }
    apple.href = '/apple-touch-icon.png';

    return () => {
      renderVersion++;
      window.removeEventListener('gemello:badge-total', onBadge);
      favicon.href = baseIcon;
    };
  }, []);
}
