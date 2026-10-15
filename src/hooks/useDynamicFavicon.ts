import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { resolveAvatarUrl } from '@/lib/avatarUrl';

/**
 * Dynamically sets the browser favicon and apple-touch-icon
 * to the user's profile photo. Falls back to defaults.
 */
export function useDynamicFavicon() {
  useEffect(() => {
    let baseIcon = '/favicon.png';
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
        } catch { /* Signed avatars can be unavailable for canvas drawing. */ }
      };
      image.onerror = () => { if (baseIcon !== '/favicon.png') { baseIcon = '/favicon.png'; drawBadge(); } };
      image.src = baseIcon;
    };
    const onBadge = (event: Event) => {
      badgeCount = Number((event as CustomEvent<number>).detail) || 0;
      drawBadge();
    };
    window.addEventListener('gemello:badge-total', onBadge);
    const setIcon = (url: string) => {
      baseIcon = url;
      // Favicon
      let favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
      }
      favicon.href = url;

      // Apple touch icon
      let apple = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
      if (!apple) {
        apple = document.createElement('link');
        apple.rel = 'apple-touch-icon';
        document.head.appendChild(apple);
      }
      apple.href = url;
      drawBadge();
    };

    const loadProfilePhoto = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('user_id', session.user.id)
        .single();

      if (data?.avatar_url) {
        const signed = await resolveAvatarUrl(data.avatar_url);
        if (signed) setIcon(signed);
      }
    };

    loadProfilePhoto();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfilePhoto();
      } else {
        setIcon('/favicon.png');
      }
    });

    return () => {
      renderVersion++;
      subscription.unsubscribe();
      window.removeEventListener('gemello:badge-total', onBadge);
    };
  }, []);
}
