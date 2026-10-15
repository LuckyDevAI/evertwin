import { cn } from '@/lib/utils';
export default function NotificationBadge({ count = 0, className }: { count?: number; className?: string }) {
  if (count <= 0) return null;
  return <span className={cn('notification-badge pointer-events-none absolute right-0 top-0 z-20 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none ring-2 ring-background', className)} role="status" aria-label={`${count} notifiche non lette`}>{count > 99 ? '99+' : count}</span>;
}