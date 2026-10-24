import { useEffect, useRef } from 'react';
import OneSignal from 'react-onesignal';
import { supabase } from '@/integrations/supabase/client';
import { recordNotification, markNotificationsRead } from '@/lib/notificationBadges';
import { isNativeApp } from '@/hooks/useIsNativeApp';
import { setNativePushAccount } from '@/lib/telfyNative';
import { registerTelfyPushDevice } from '@/lib/telfyPushDevice';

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
    let alive=true;let pendingUser:string|null=null;let lastUser:string|null|undefined;let sessionLoaded=false;let deviceLinked=false;
    const sync=(force=false)=>{
      if(!alive || !sessionLoaded || !isNativeApp() || (!force&&pendingUser===lastUser))return;
      if(setNativePushAccount(pendingUser))lastUser=pendingUser;
      if(pendingUser && !deviceLinked)void registerTelfyPushDevice().then(r=>{if(alive&&r.registered)deviceLinked=true;});
    };
    void supabase.auth.getSession().then(({data:{session}})=>{if(alive && session){pendingUser=session.user.id;sessionLoaded=true;sync();}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==='INITIAL_SESSION' && !session)return;
      if((session?.user.id??null)!==pendingUser)deviceLinked=false;pendingUser=session?.user.id??null;sessionLoaded=true;sync();
    });
    const timers=[500,1500,3000,7000].map(delay=>window.setTimeout(()=>sync(true),delay));
    const resume=()=>sync(true);
    window.addEventListener('pageshow',resume);
    return ()=>{alive=false;subscription.unsubscribe();timers.forEach(window.clearTimeout);window.removeEventListener('pageshow',resume);};
  },[]);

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
