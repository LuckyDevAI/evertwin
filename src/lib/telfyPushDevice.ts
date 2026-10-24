import { supabase } from '@/integrations/supabase/client';
import { getNativePushSubscriptionId } from '@/lib/telfyNative';
import { isIOSDevice } from '@/hooks/useIsNativeApp';
export type TelfyDeviceStatus={registered:boolean;enabled?:boolean;tokenPresent?:boolean;reason?:string};
let inFlight:Promise<TelfyDeviceStatus>|null=null;
/** Links this phone's native push subscription to the signed-in account (single-flight). */
export function registerTelfyPushDevice():Promise<TelfyDeviceStatus> {
  if(inFlight)return inFlight;
  inFlight=(async()=>{
    const subscriptionId=await getNativePushSubscriptionId();
    if(!subscriptionId)return {registered:false,reason:'no_subscription'};
    const {data:{session}}=await supabase.auth.getSession();
    if(!session)return {registered:false,reason:'signed_out'};
    const {data,error}=await supabase.functions.invoke('telfy',{body:{action:'register_device',subscriptionId,platform:isIOSDevice()?'ios':'android'},headers:{Authorization:`Bearer ${session.access_token}`}});
    if(error||!data)return {registered:false,reason:'server'};
    return data as TelfyDeviceStatus;
  })().finally(()=>{inFlight=null;});
  return inFlight;
}
