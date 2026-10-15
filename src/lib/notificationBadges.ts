export interface BadgeEvent { tab: string; read: boolean }
interface BadgeStore {
  list(): Promise<BadgeEvent[]>;
  setUser(user: string | null): Promise<void>;
  add(id: string, tab?: string): Promise<void>;
  markRead(tab: string): Promise<void>;
}
declare global {
  interface Window {
    GemelloBadges?: BadgeStore;
    gemelloDesktop?: { setBadge(count: number): void };
  }
}
let loading: Promise<BadgeStore> | undefined;
export function getBadgeStore(): Promise<BadgeStore> {
  if (window.GemelloBadges) return Promise.resolve(window.GemelloBadges);
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/notification-badges.js';
    script.onload = () => window.GemelloBadges ? resolve(window.GemelloBadges) : reject(new Error('Badges unavailable'));
    script.onerror = () => { loading = undefined; reject(new Error('Badges unavailable')); };
    document.head.appendChild(script);
  });
  return loading;
}
export function recordNotification(id: string, tab = 'chat') {
  void getBadgeStore().then(store => store.add(id, tab)).catch(() => {});
}
export function markNotificationsRead(tab: string) {
  void getBadgeStore().then(store => store.markRead(tab)).catch(() => {});
}
export function countUnread(events: BadgeEvent[]): Record<string, number> {
  return events.reduce<Record<string, number>>((counts, event) => {
    if (!event.read) counts[event.tab] = (counts[event.tab] || 0) + 1;
    return counts;
  }, {});
}