import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { recordNotification, markNotificationsRead } from '@/lib/notificationBadges';
import type { TelfyCall, TelfySettings } from '@/lib/telfy';
import { TELFY_PREALERT_TIMEOUT_MS } from '@/lib/telfyRinging';
import { loadTelfyDeviceSchedule } from '@/lib/telfy';
import { useDeviceAlertRefresh, useDeviceAlertDeadlines } from '@/hooks/useDeviceAlertSchedule';
import { useBackgroundTicker } from '@/hooks/useBackgroundTicker';
const TelfyCallScreen=lazy(()=>import('./TelfyCallScreen'));
export default function TelfyRuntime(){
  const [userId,setUserId]=useState<string|null>(null); const [call,setCall]=useState<TelfyCall|null>(null); const [settings,setSettings]=useState<TelfySettings|null>(null);
  const seen=useRef(new Set<string>()); const current=useRef<TelfyCall|null>(null);current.current=call;
  const [scheduledCalls,setScheduledCalls]=useState<TelfyCall[]>([]);
  const reload=useRef<()=>unknown>(()=>{});
  const location=useLocation(); const navigate=useNavigate(); const queries=useQueryClient();
  useEffect(()=>{
    let alive=true;void supabase.auth.getSession().then(({data:{session}})=>{if(alive)setUserId(session?.user.id??null);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(alive)setUserId(session?.user.id??null);});
    return ()=>{alive=false;subscription.unsubscribe();};
  },[]);
  useEffect(()=>{seen.current.clear();current.current=null;setCall(null);setSettings(null);setScheduledCalls([]);},[userId]);
  useDeviceAlertRefresh(()=>reload.current(),!!userId,['reminders','alarms','routines','agenda-todos','calendar-connections','calendar-events','telfy-settings']);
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
    let busy=false;let again=false;
    const load=async()=>{
      if(busy){again=true;return;}busy=true;
      do {
        again=false;
        try {
          const [calls,result]=await Promise.all([loadTelfyDeviceSchedule(),supabase.from('telfy_settings').select('*').eq('user_id',userId).maybeSingle()]);
          if(alive){setScheduledCalls(calls.filter(c=>c.user_id===userId));if(!result.error)setSettings(result.data);}
        } catch { /* Keep the last successful device schedule while offline. */ }
      } while(alive&&again);
      busy=false;
    };
    reload.current=load;void load();
    return ()=>{alive=false;reload.current=()=>{};};
  },[userId]);
  const checkLocal=useCallback(()=>{
    if(!userId||current.current||document.visibilityState==='hidden')return;
    for(const incoming of scheduledCalls){
      if(incoming.user_id!==userId)continue;
      const late=Date.now()-Date.parse(incoming.due_at);
      if(late<0||late>=(incoming.lead_minutes>0?TELFY_PREALERT_TIMEOUT_MS:120000))continue;
      if(seen.current.has(`${incoming.id}:${incoming.attempt}`))continue;
      show(incoming);break;
    }
  },[userId,scheduledCalls,show]);
  useDeviceAlertDeadlines(scheduledCalls.map(c=>Date.parse(c.due_at)),checkLocal,!!userId);
  // Local-only recovery for clock changes, overlapping calls and suspended workers.
  useBackgroundTicker(checkLocal,10000,!!userId&&scheduledCalls.length>0);
  useEffect(()=>{checkLocal();},[checkLocal,call]);
  useEffect(()=>{
    if(!userId)return;
    const id=new URLSearchParams(location.search).get('telfyCall');
    if(!id||!/^[0-9a-f-]{36}$/i.test(id))return;
    let alive=true;
    void supabase.from('telfy_calls').select('*').eq('user_id',userId).eq('id',id).in('status',['pending','ringing','snoozed','missed']).maybeSingle().then(({data})=>{
      if(alive&&data&&Date.parse(data.due_at)<=Date.now())show(data,true);
    });
    return()=>{alive=false;};
  },[userId,location.search,show]);
  const close=()=>{current.current=null;setCall(null);void queries.invalidateQueries({queryKey:['telfy-history',userId]});void queries.invalidateQueries({queryKey:['telfy-usage',userId]});const params=new URLSearchParams(location.search);if(params.has('telfyCall')){params.delete('telfyCall');navigate({pathname:location.pathname,search:params.toString()},{replace:true});}};
  return call?<Suspense fallback={null}><TelfyCallScreen key={`${call.id}:${call.attempt}`} call={call} settings={settings} onClose={close}/></Suspense>:null;
}