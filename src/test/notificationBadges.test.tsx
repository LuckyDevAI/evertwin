import { describe, expect, it } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import NotificationBadge from '@/components/NotificationBadge';
import { countUnread } from '@/lib/notificationBadges';

describe('Notification badges', () => {
  it('counts unread deliveries per function, excluding read events', () => {
    expect(countUnread([{ tab: 'reminders', read: false }, { tab: 'reminders', read: false }, { tab: 'chat', read: false }, { tab: 'chat', read: true }])).toEqual({ reminders: 2, chat: 1 });
  });
  it('hides zero and displays the capped count accessibly', () => {
    const { rerender } = render(<NotificationBadge count={0} />);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<NotificationBadge count={123} />);
    expect(screen.getByRole('status')).toHaveTextContent('99+');
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', '123 notifiche non lette');
    cleanup();
  });
});