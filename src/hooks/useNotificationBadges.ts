import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { countUnread, getBadgeStore, markNotificationsRead } from '@/lib/notificationBadges';

let counts: Record<string, number> = {};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => counts;
export function useNotificationBadges() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

// Mounted once, inside the router. Counts remain scoped to the signed-in account.
export function NotificationBadgeSync() {
  const location = useLocation();
  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      try {
        const store = await getBadgeStore();
        const next = countUnread(await store.list());
        if (cancelled) return;
        counts = next;
        listeners.forEach(listener => listener());
        const total = Object.values(next).reduce((a, b) => a + b, 0);
        window.gemelloDesktop?.setBadge(total);
        // Keep page titles set by SEOHead; only add/remove the unread prefix.
        const title = document.title.replace(/^\(\d+\)\s*/, '');
        const desired = total ? `(${total}) ${title}` : title;
        if (document.title !== desired) document.title = desired;
        window.dispatchEvent(new CustomEvent('gemello:badge-total', { detail: total }));
      } catch { /* Storage is optional; never interrupt navigation. */ }
    };
    const setUser = (id: string | null) => {
      void getBadgeStore().then(store => store.setUser(id)).then(refresh).catch(() => {});
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user.id ?? null));
    const workerMessage = (event: MessageEvent) => { if (event.data?.type === 'gemello:badges-changed') void refresh(); };
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gemello-badges') : null;
    if (channel) channel.onmessage = () => void refresh();
    window.addEventListener('gemello:badges-changed', refresh);
    navigator.serviceWorker?.addEventListener('message', workerMessage);
    const titles = new MutationObserver(() => void refresh());
    const title = document.querySelector('title');
    if (title) titles.observe(title, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelled = true;
      subscription.unsubscribe();
      channel?.close();
      titles.disconnect();
      window.removeEventListener('gemello:badges-changed', refresh);
      navigator.serviceWorker?.removeEventListener('message', workerMessage);
    };
  }, []);
  useEffect(() => {
    if (location.pathname !== '/home') return;
    const tab = new URLSearchParams(location.search).get('tab');
    if (tab) markNotificationsRead(tab);
  }, [location.pathname, location.search]);
  return null;
}