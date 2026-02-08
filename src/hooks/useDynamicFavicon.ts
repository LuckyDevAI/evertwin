import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Dynamically sets the browser favicon (and PWA icon on next install)
 * to the user's profile photo. Falls back to /favicon.ico.
 */
export function useDynamicFavicon() {
  useEffect(() => {
    const setFavicon = (url: string) => {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = url;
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
        setFavicon(data.avatar_url);
      }
    };

    loadProfilePhoto();

    // Listen for auth changes to update favicon
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfilePhoto();
      } else {
        setFavicon('/favicon.ico');
      }
    });

    return () => subscription.unsubscribe();
  }, []);
}
