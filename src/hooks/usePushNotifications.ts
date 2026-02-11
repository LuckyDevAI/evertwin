import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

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

const isNative = Capacitor.isNativePlatform();

export function usePushNotifications() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (isNative) {
      setIsSupported(true);
      checkNativePermission();
    } else {
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      setIsSupported(supported);
      if (supported) {
        setPermission(Notification.permission);
        checkExistingSubscription();
      }
    }
  }, []);

  const checkNativePermission = async () => {
    try {
      const result = await PushNotifications.checkPermissions();
      if (result.receive === 'granted') {
        setPermission('granted');
        setIsSubscribed(true);
      }
    } catch (e) {
      console.error('Error checking native push permission:', e);
    }
  };

  const checkExistingSubscription = async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw-push.js');
      if (registration) {
        const subscription = await (registration as any).pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      }
    } catch (e) {
      console.error('Error checking push subscription:', e);
    }
  };

  const subscribeNative = async (): Promise<boolean> => {
    try {
      const permResult = await PushNotifications.requestPermissions();
      if (permResult.receive !== 'granted') {
        toast.error('Permesso notifiche negato');
        return false;
      }
      setPermission('granted');

      await PushNotifications.register();

      // Listen for registration token
      PushNotifications.addListener('registration', async (token) => {
        console.log('FCM token:', token.value);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .eq('endpoint', `fcm://${token.value}`);

        await supabase
          .from('push_subscriptions')
          .insert([{
            user_id: user.id,
            endpoint: `fcm://${token.value}`,
            p256dh: '',
            auth: '',
            subscription_json: { type: 'fcm', token: token.value } as any,
          }]);

        setIsSubscribed(true);
        toast.success('Notifiche push native attivate! 🔔');
      });

      PushNotifications.addListener('registrationError', (err) => {
        console.error('Push registration error:', err);
        toast.error('Errore registrazione notifiche');
      });

      // Handle received notifications
      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Push received:', notification);
        toast(notification.title || 'Notifica', {
          description: notification.body,
        });
      });

      PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        console.log('Push action:', action);
      });

      return true;
    } catch (error) {
      console.error('Error subscribing native push:', error);
      toast.error("Errore nell'attivazione delle notifiche push native");
      return false;
    }
  };

  const subscribeWeb = async (): Promise<boolean> => {
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        toast.error('Permesso notifiche negato');
        return false;
      }

      const registration = await navigator.serviceWorker.register('/sw-push.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      const { data: vapidResponse, error: vapidError } = await supabase.functions.invoke('push-vapid-key', {
        method: 'GET',
      });

      if (vapidError || !vapidResponse?.publicKey) {
        throw new Error('Impossibile ottenere la chiave VAPID');
      }

      const applicationServerKey = urlBase64ToUint8Array(vapidResponse.publicKey).buffer as ArrayBuffer;

      const subscription = await (registration as any).pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non autenticato');

      const subJson = subscription.toJSON();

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
      toast.error("Errore nell'attivazione delle notifiche push");
      return false;
    }
  };

  const subscribe = useCallback(async () => {
    if (!isSupported) return false;
    setIsLoading(true);
    try {
      return isNative ? await subscribeNative() : await subscribeWeb();
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  const unsubscribe = useCallback(async () => {
    try {
      if (isNative) {
        await PushNotifications.removeAllListeners();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from('push_subscriptions')
            .delete()
            .eq('user_id', user.id)
            .ilike('endpoint', 'fcm://%');
        }
      } else {
        const registration = await navigator.serviceWorker.getRegistration('/sw-push.js');
        if (registration) {
          const subscription = await (registration as any).pushManager.getSubscription();
          if (subscription) {
            await subscription.unsubscribe();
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
      }
      setIsSubscribed(false);
      toast.info('Notifiche push disattivate');
    } catch (error) {
      console.error('Error unsubscribing from push:', error);
    }
  }, []);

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
