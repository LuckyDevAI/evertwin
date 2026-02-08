import { Bell, BellOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePushNotifications } from '@/hooks/usePushNotifications';

const PushNotificationToggle = () => {
  const { isSubscribed, isSupported, isLoading, permission, subscribe, unsubscribe } = usePushNotifications();

  if (!isSupported) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff className="h-4 w-4" />
        <span>Notifiche push non supportate dal browser</span>
      </div>
    );
  }

  if (permission === 'denied') {
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <BellOff className="h-4 w-4" />
        <span>Permesso notifiche negato. Abilitalo dalle impostazioni del browser.</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-primary" />
        <div>
          <p className="text-sm font-medium">Notifiche push</p>
          <p className="text-xs text-muted-foreground">
            {isSubscribed
              ? 'Riceverai notifiche anche quando l\'app è chiusa'
              : 'Attiva per ricevere promemoria anche a schermo spento'}
          </p>
        </div>
      </div>
      <Button
        variant={isSubscribed ? 'outline' : 'default'}
        size="sm"
        onClick={isSubscribed ? unsubscribe : subscribe}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isSubscribed ? (
          'Disattiva'
        ) : (
          'Attiva'
        )}
      </Button>
    </div>
  );
};

export default PushNotificationToggle;
