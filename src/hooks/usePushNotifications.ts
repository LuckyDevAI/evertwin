import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setIsSupported(supported);

    if (supported) {
      setPermission(Notification.permission);
      checkExistingSubscription();
    }
  }, []);

  const checkExistingSubscription = async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw-push.js');
      if (registration) {
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      }
    } catch (e) {
      console.error('Error checking push subscription:', e);
    }
  };

  const subscribe = useCallback(async () => {
    if (!isSupported) return false;
    setIsLoading(true);

    try {
      // 1. Get permission
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        toast.error('Permesso notifiche negato');
        return false;
      }

      // 2. Register push service worker
      const registration = await navigator.serviceWorker.register('/sw-push.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      // 3. Get VAPID public key from edge function
      const { data: vapidResponse, error: vapidError } = await supabase.functions.invoke('push-vapid-key', {
        method: 'GET',
      });

      if (vapidError || !vapidResponse?.publicKey) {
        throw new Error('Impossibile ottenere la chiave VAPID');
      }

      const applicationServerKey = urlBase64ToUint8Array(vapidResponse.publicKey).buffer as ArrayBuffer;

      // 4. Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      // 5. Save subscription to database
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const subJson = subscription.toJSON();

      // Delete existing subscription for this endpoint, then insert new one
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('user_id', user.id)
        .eq('endpoint', subscription.endpoint);

      const { error: insertError } = await supabase
        .from('push_subscriptions')
        .insert([{
          user_id: user.id,
          endpoint: subscription.endpoint,
          p256dh: subJson.keys?.p256dh || '',
          auth: subJson.keys?.auth || '',
          subscription_json: subJson as unknown as import('@/integrations/supabase/types').Json,
        }]);
      
      if (insertError) throw insertError;

      setIsSubscribed(true);
      toast.success('Notifiche push attivate! 🔔');
      return true;
    } catch (error) {
      console.error('Error subscribing to push:', error);
      toast.error('Errore nell\'attivazione delle notifiche push');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  const unsubscribe = useCallback(async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw-push.js');
      if (registration) {
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await subscription.unsubscribe();

          // Remove from database
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase
              .from('push_subscriptions')
              .delete()
              .eq('user_id', user.id)
              .eq('endpoint', subscription.endpoint);
          }
        }
      }
      setIsSubscribed(false);
      toast.info('Notifiche push disattivate');
    } catch (error) {
      console.error('Error unsubscribing from push:', error);
    }
  }, []);

  // Send a push notification to the current user
  const sendPush = useCallback(async (title: string, body: string) => {
    try {
      const { error } = await supabase.functions.invoke('send-push', {
        body: { title, body },
      });
      if (error) throw error;
    } catch (error) {
      console.error('Error sending push:', error);
    }
  }, []);

  return {
    isSubscribed,
    isSupported,
    isLoading,
    permission,
    subscribe,
    unsubscribe,
    sendPush,
  };
}
