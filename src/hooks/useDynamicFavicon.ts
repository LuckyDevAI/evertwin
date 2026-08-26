import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { resolveAvatarUrl } from '@/lib/avatarUrl';

/**
 * Dynamically sets the browser favicon and apple-touch-icon
 * to the user's profile photo. Falls back to defaults.
 */
export function useDynamicFavicon() {
  useEffect(() => {
    const setIcon = (url: string) => {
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

    return () => subscription.unsubscribe();
  }, []);
}
