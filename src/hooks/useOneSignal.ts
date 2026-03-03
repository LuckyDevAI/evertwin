import { useEffect, useRef } from 'react';
import OneSignal from 'react-onesignal';
import { supabase } from '@/integrations/supabase/client';

const ONESIGNAL_APP_ID = '82a5d4c9-72ef-4927-8fcd-9da3918b61d0';

export function useOneSignal() {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    OneSignal.init({
      appId: ONESIGNAL_APP_ID,
      allowLocalhostAsSecureOrigin: true,
    }).then(() => {
      console.log('[OneSignal] initialized');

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
