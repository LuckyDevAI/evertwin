import { isNativeApp } from '@/hooks/useIsNativeApp';
import { isCapacitorNative } from '@/lib/nativePlatform';
// Capacitor builds use the official OneSignal Cordova plugin, exposed at window.plugins.OneSignal.
interface CapOneSignal {
  initialize:(appId:string)=>void; login:(id:string)=>void; logout:()=>void;
  Notifications:{requestPermission:(fallback?:boolean)=>Promise<boolean>};
  User:{pushSubscription:{getIdAsync:()=>Promise<string|null>}};
}
const CAP_ONESIGNAL_APP_ID='82a5d4c9-72ef-4927-8fcd-9da3918b61d0';
let capReady=false;
function capOneSignal():CapOneSignal|undefined {
  if(!isCapacitorNative())return undefined;
  const os=(window as unknown as {plugins?:{OneSignal?:CapOneSignal}}).plugins?.OneSignal;
  if(os&&!capReady){try{os.initialize(CAP_ONESIGNAL_APP_ID);capReady=true;}catch{return undefined;}}
  return os;
}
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
  const cap=capOneSignal();
  if(cap){try{if(userId)cap.login(userId);else cap.logout();return true;}catch{return false;}}
  const sdk=nativeSDK()?.OneSignal;
  try {
    if(userId && sdk?.setExternalUserId){sdk.setExternalUserId(userId);return true;}
    if(!userId && sdk?.removeExternalUserId){sdk.removeExternalUserId();return true;}
  } catch { /* An unavailable native capability must not interrupt login. */ }
  return false;
}
export function requestNativeTelfyPush():boolean {
  if(!isNativeApp())return false;
  const cap=capOneSignal();
  if(cap){void cap.Notifications.requestPermission(true).catch(()=>{});return true;}
  try {const sdk=nativeSDK()?.OneSignal;if(!sdk?.optInUser)return false;sdk.optInUser();return true;}catch{return false;}
}
export function vibrateTelfy(){
  try {const sdk=isNativeApp()?nativeSDK()?.haptics:undefined;if(sdk?.trigger){sdk.trigger({effect:'notificationWarning'});return;}}catch{}
  navigator.vibrate?.([300,150,300]);
}// WTN keys this callback as "getPlayerId"; the timeout covers builds without native push.
export function getNativePushSubscriptionId(timeoutMs=6000):Promise<string|null> {
  const cap=capOneSignal();
  if(cap){
    return new Promise(resolve=>{
      const timer=window.setTimeout(()=>resolve(null),timeoutMs);
      cap.User.pushSubscription.getIdAsync().then(id=>{window.clearTimeout(timer);resolve(typeof id==='string'&&/^[A-Za-z0-9-]{8,100}$/.test(id)?id:null);},()=>{window.clearTimeout(timer);resolve(null);});
    });
  }
  const sdk=(nativeSDK()?.OneSignal as {getPlayerId?:()=>Promise<unknown>}|undefined);
  if(!isNativeApp()||!sdk?.getPlayerId)return Promise.resolve(null);
  return new Promise(resolve=>{
    const timer=window.setTimeout(()=>resolve(null),timeoutMs);
    try {
      sdk.getPlayerId!().then(id=>{window.clearTimeout(timer);resolve(typeof id==='string'&&/^[A-Za-z0-9-]{8,100}$/.test(id)?id:null);},()=>{window.clearTimeout(timer);resolve(null);});
    } catch {window.clearTimeout(timer);resolve(null);}
  });
}
