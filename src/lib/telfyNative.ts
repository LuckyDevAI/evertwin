import { isNativeApp } from '@/hooks/useIsNativeApp';
interface NativeOneSignal {
  setExternalUserId?: (id:string)=>void;
  removeExternalUserId?: ()=>void;
  optInUser?: ()=>void;
}
interface NativeTelfySDK {
  OneSignal?: NativeOneSignal;
  haptics?: {trigger?: (options:{effect:string})=>void};
}
function nativeSDK():NativeTelfySDK|undefined {
  return (window as unknown as {WTN?:NativeTelfySDK}).WTN;
}
// Verified in the bundled WTN 1.1.3 SDK; no callback registration is necessary.
export function setNativePushAccount(userId:string|null):boolean {
  const sdk=nativeSDK()?.OneSignal;
  try {
    if(userId && sdk?.setExternalUserId){sdk.setExternalUserId(userId);return true;}
    if(!userId && sdk?.removeExternalUserId){sdk.removeExternalUserId();return true;}
  } catch { /* An unavailable native capability must not interrupt login. */ }
  return false;
}
export function requestNativeTelfyPush():boolean {
  if(!isNativeApp())return false;
  try {const sdk=nativeSDK()?.OneSignal;if(!sdk?.optInUser)return false;sdk.optInUser();return true;}catch{return false;}
}
export function vibrateTelfy(){
  try {const sdk=isNativeApp()?nativeSDK()?.haptics:undefined;if(sdk?.trigger){sdk.trigger({effect:'notificationWarning'});return;}}catch{}
  navigator.vibrate?.([300,150,300]);
}