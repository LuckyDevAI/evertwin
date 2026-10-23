import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { recordNotification, markNotificationsRead } from '@/lib/notificationBadges';
import type { TelfyCall, TelfySettings } from '@/lib/telfy';
import { TELFY_PREALERT_TIMEOUT_MS } from '@/lib/telfyRinging';
const TelfyCallScreen=lazy(()=>import('./TelfyCallScreen'));
export default function TelfyRuntime(){
  const [userId,setUserId]=useState<string|null>(null); const [call,setCall]=useState<TelfyCall|null>(null); const [settings,setSettings]=useState<TelfySettings|null>(null);
  const seen=useRef(new Set<string>()); const busy=useRef(false); const current=useRef<TelfyCall|null>(null);current.current=call;
  const location=useLocation(); const navigate=useNavigate(); const queries=useQueryClient();
  useEffect(()=>{
    let alive=true;void supabase.auth.getSession().then(({data:{session}})=>{if(alive)setUserId(session?.user.id??null);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(alive)setUserId(session?.user.id??null);});
    return ()=>{alive=false;subscription.unsubscribe();};
  },[]);
  useEffect(()=>{seen.current.clear();setCall(null);setSettings(null);},[userId]);
  useEffect(()=>{
    if(!userId)return;let alive=true;
    const load=()=>{void supabase.from('telfy_settings').select('*').eq('user_id',userId).maybeSingle().then(({data})=>{if(alive)setSettings(data);});};load();
    window.addEventListener('telfy:settings',load);return ()=>{alive=false;window.removeEventListener('telfy:settings',load);};
  },[userId]);
  const show=useCallback((incoming:TelfyCall,force=false)=>{
    if(incoming.user_id!==userId || current.current)return;
    const key=`${incoming.id}:${incoming.attempt}`;
    if(!force && seen.current.has(key))return;seen.current.add(key);
    current.current=incoming;
    recordNotification(`telfy:${key}`,'telfy');markNotificationsRead('telfy');setCall(incoming);
  },[userId]);
  useEffect(()=>{
    const incoming=(event:Event)=>{const detail=(event as CustomEvent<TelfyCall>).detail;if(detail?.id)show(detail,true);};
    window.addEventListener('telfy:incoming',incoming);return ()=>window.removeEventListener('telfy:incoming',incoming);
  },[show]);
  useEffect(()=>{
    if(!userId)return;let alive=true;
    const scheduled=new Map<string,number>();
    const check=async()=>{
      if(busy.current || current.current || document.visibilityState==='hidden')return;busy.current=true;
      try {
        const id=new URLSearchParams(location.search).get('telfyCall');
        let query=supabase.from('telfy_calls').select('*').eq('user_id',userId).in('status',['pending','ringing','snoozed','missed']).lte('due_at',new Date(Date.now()+20000).toISOString());
        if(id && /^[0-9a-f-]{36}$/i.test(id))query=query.eq('id',id);
        else query=query.gte('due_at',new Date(Date.now()-120000).toISOString()).neq('status','missed');
        const {data}=await query.order('due_at').limit(3);
        if(alive){for(const incoming of data??[]){
          const key=`${incoming.id}:${incoming.attempt}`;
          const delay=new Date(incoming.due_at).getTime()-Date.now();
          if(!id && incoming.lead_minutes>0 && -delay>=TELFY_PREALERT_TIMEOUT_MS)continue;
          if(seen.current.has(key)||scheduled.has(key))continue;
          if(delay>0){scheduled.set(key,window.setTimeout(()=>{scheduled.delete(key);if(alive&&document.visibilityState!=='hidden')void check();},delay));continue;}
          show(incoming);break;
        }}
      }finally{busy.current=false;}
    };
    void check();const timer=window.setInterval(()=>void check(),20000);const visible=()=>void check();document.addEventListener('visibilitychange',visible);
    return ()=>{alive=false;window.clearInterval(timer);for(const timeout of scheduled.values())window.clearTimeout(timeout);document.removeEventListener('visibilitychange',visible);};
  },[userId,location.search,show]);
  const close=()=>{current.current=null;setCall(null);void queries.invalidateQueries({queryKey:['telfy-history',userId]});void queries.invalidateQueries({queryKey:['telfy-usage',userId]});const params=new URLSearchParams(location.search);if(params.has('telfyCall')){params.delete('telfyCall');navigate({pathname:location.pathname,search:params.toString()},{replace:true});}};
  return call?<Suspense fallback={null}><TelfyCallScreen key={`${call.id}:${call.attempt}`} call={call} settings={settings} onClose={close}/></Suspense>:null;
}