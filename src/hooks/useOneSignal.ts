import { useEffect, useRef } from 'react';
import OneSignal from 'react-onesignal';
import { supabase } from '@/integrations/supabase/client';
import { recordNotification, markNotificationsRead } from '@/lib/notificationBadges';
import { isNativeApp } from '@/hooks/useIsNativeApp';

const ONESIGNAL_APP_ID = '82a5d4c9-72ef-4927-8fcd-9da3918b61d0';

const shouldInitOneSignal = () => {
  if (typeof window === "undefined") return false;
  if (!import.meta.env.PROD) return false;
  if (isNativeApp()) return false; // Native push is owned by the wrapper SDK.

  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return false;
  if (host.startsWith("id-preview--") || host.endsWith("lovable.app")) return false;

  return true;
};

export function useOneSignal() {
  const initialized = useRef(false);

  useEffect(() => {
    if (!shouldInitOneSignal()) return;
    if (initialized.current) return;
    initialized.current = true;

    void OneSignal.init({
      appId: ONESIGNAL_APP_ID,
    }).then(() => {
      console.log('[OneSignal] initialized');
      OneSignal.Notifications.addEventListener('foregroundWillDisplay', event => {
        const notification = event.notification;
        const extra = notification.additionalData as { tab?: string } | undefined;
        recordNotification(notification.notificationId, extra?.tab || 'chat');
      });
      OneSignal.Notifications.addEventListener('click', event => {
        const extra = event.notification.additionalData as { tab?: string } | undefined;
        markNotificationsRead(extra?.tab || 'chat');
      });

      // Tag the user with their Supabase user_id for targeted pushes
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          OneSignal.login(user.id);
          OneSignal.User.addTag('user_id', user.id);
        }
      });
    }).catch((err) => {
      console.warn('[OneSignal] init error:', err);
    });
  }, []);
}
