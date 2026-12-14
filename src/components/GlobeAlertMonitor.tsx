import { useEffect, useState } from 'react';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { MapPin,RefreshCw,Phone,ShieldAlert,LocateFixed } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/hooks/useLanguage';
import { openTelfyCall,type TelfyCall } from '@/lib/telfy';
import { notifyDeviceAlertsChanged } from '@/lib/deviceAlertSchedule';
import { globeIntervalMinutes,globeNames,globeNamesEn,type GlobeFeed,type GlobeLevel } from '../../supabase/functions/_shared/globe-alert';
import type { Database } from '@/integrations/supabase/types';
type Settings=Database['public']['Tables']['globe_alert_settings']['Row'];
type Result={settings:Settings|null;feed:GlobeFeed;level?:GlobeLevel;monitor?:{category:keyof typeof globeNames;level:GlobeLevel;events:GlobeFeed['events']}[];calls:TelfyCall[]};
const colors:Record<GlobeLevel,string>={green:'bg-green-500',yellow:'bg-yellow-400',red:'bg-red-500',unknown:'bg-muted-foreground'};
export default function GlobeAlertMonitor(){
 const {currentLanguage}=useLanguage(),en=currentLanguage.startsWith('en');
 const [userId,setUserId]=useState<string|null>(null),[locating,setLocating]=useState(false),[error,setError]=useState(''),[city,setCity]=useState('');
 const queries=useQueryClient();
 const labels:Record<GlobeLevel,string>=en?{green:'No alert detected',yellow:'Attention',red:'Danger',unknown:'Data unavailable'}:{green:'Nessuna allerta rilevata',yellow:'Attenzione',red:'Pericolo',unknown:'Dati non disponibili'};
 useEffect(()=>{let alive=true;void supabase.auth.getSession().then(({data:{session}})=>{if(alive)setUserId(session?.user.id??null);});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{if(alive)setUserId(s?.user.id??null);});return()=>{alive=false;subscription.unsubscribe();};},[]);
 async function invoke(body:Record<string,unknown>):Promise<Result>{
  const {data,error}=await supabase.functions.invoke('globe-alert',{body});if(error||data?.error)throw Error(en?'Unable to update Globe Alert.':'Impossibile aggiornare Globe Alert.');
  for(const call of (data.calls??[])) {notifyDeviceAlertsChanged();openTelfyCall(call);}
  return data;
 }
 const monitor=useQuery({queryKey:['globe-monitor',userId],enabled:!!userId,queryFn:()=>invoke({action:'check'}),retry:1,refetchInterval:q=>globeIntervalMinutes(q.state.data?.level??'unknown')*60000,refetchIntervalInBackground:false,refetchOnWindowFocus:'always',staleTime:60000});
 const save=useMutation({mutationFn:(body:Record<string,unknown>)=>invoke({action:'save',language:en?'en':'it',...body}),onSuccess:data=>{queries.setQueryData(['globe-monitor',userId],data);setError('');},onError:()=>setError(en?'Location could not be saved. Try again.':'Località non salvata. Riprova.')});
 const settings=monitor.data?.settings;
 const locate=()=>{
  setError('');if(!navigator.geolocation){setError(en?'Choose a city below.':'Scegli una città qui sotto.');return;}setLocating(true);
  navigator.geolocation.getCurrentPosition(p=>{setLocating(false);save.mutate({latitude:p.coords.latitude,longitude:p.coords.longitude,radius_km:settings?.radius_km??50,location_name:en?'Near me':'Vicino a me'});},()=>{setLocating(false);setError(en?'Location not allowed. Choose a city below.':'Posizione non autorizzata. Scegli una città qui sotto.');},{enableHighAccuracy:false,timeout:10000,maximumAge:3600000});
 };
 const citySearch=useMutation({mutationFn:async()=>{
  const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=5&language=${en?'en':'it'}&format=json`,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('City unavailable');return (await r.json()).results??[];
 },onError:()=>setError(en?'City search unavailable.':'Ricerca città non disponibile.')});
 const rows=monitor.data?.monitor??Object.keys(globeNames).map(category=>({category:category as keyof typeof globeNames,level:'unknown' as GlobeLevel,events:[]}));
 const events=rows.flatMap(r=>r.events).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 return <section aria-label={en?'Globe Alert danger monitor':'Monitor pericoli Globe Alert'} className="rounded-xl border border-border bg-card p-4 space-y-4">
  <div className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-primary"/><h3 className="font-display text-lg font-bold">{en?'Near me · Danger monitor':'Vicino a me · Monitor pericoli'}</h3><Button variant="ghost" size="icon" className="ml-auto shrink-0" aria-label={en?'Update danger monitor':'Aggiorna monitor pericoli'} disabled={!userId||monitor.isFetching} onClick={()=>void monitor.refetch()}><RefreshCw className={`h-4 w-4 ${monitor.isFetching?'animate-spin':''}`}/></Button></div>
  <p className="text-xs text-muted-foreground">{en?'Always active for your saved area. Approximate location is used only with your permission.':'Sempre attivo per la zona salvata. La posizione approssimativa viene usata solo con il tuo permesso.'}</p>
  {!userId?<p role="status">{en?'Sign in to save your area and receive Telfy alerts.':'Accedi per salvare la zona e ricevere gli avvisi Telfy.'}</p>:<>
   {settings&&<p className="flex gap-2 items-center text-sm"><MapPin className="h-4 w-4"/>{settings.location_name} · {settings.radius_km} km</p>}
   <Button variant="outline" className="w-full" onClick={locate} disabled={locating||save.isPending}><LocateFixed className="h-4 w-4 mr-2"/>{locating?(en?'Locating…':'Ricerca posizione…'):(en?'Use approximate location':'Usa posizione approssimativa')}</Button>
   <form className="flex gap-2" onSubmit={e=>{e.preventDefault();if(city.trim().length>=2)citySearch.mutate();}}><Input aria-label={en?'Choose city':'Scegli città'} placeholder={en?'Or choose a city':'Oppure scegli una città'} value={city} onChange={e=>setCity(e.target.value)}/><Button variant="secondary" disabled={citySearch.isPending||city.trim().length<2}>{en?'Search':'Cerca'}</Button></form>
   {citySearch.data&&<div className="space-y-1">{citySearch.data.length===0&&<p className="text-sm">{en?'No cities found':'Nessuna città trovata'}</p>}{citySearch.data.map((c:any)=><Button key={c.id} variant="outline" className="w-full justify-start whitespace-normal h-auto min-h-10" disabled={save.isPending} onClick={()=>{save.mutate({latitude:c.latitude,longitude:c.longitude,radius_km:settings?.radius_km??50,location_name:`${c.name}, ${c.admin1??c.country??''}`.slice(0,100)});citySearch.reset();}}>{c.name} · {c.admin1??c.country}</Button>)}</div>}
   <div className="grid grid-cols-3 gap-2" aria-label={en?'Alert radius':'Raggio avvisi'}>{[10,50,300].map(radius=><Button key={radius} aria-pressed={settings?.radius_km===radius} variant={settings?.radius_km===radius?'default':'outline'} disabled={!settings||save.isPending} onClick={()=>settings&&save.mutate({...settings,radius_km:radius})}>{radius} km</Button>)}</div>
  </>}
  {(error||monitor.isError)&&<p role="alert" className="text-sm text-destructive">{error||(en?'Sources unavailable. No safety status can be confirmed.':'Fonti non disponibili. Nessuno stato di sicurezza può essere confermato.')}</p>}
  <div className="space-y-2">{rows.map(row=><div key={row.category} className="flex items-center gap-3 rounded-lg bg-secondary/40 p-3"><span aria-hidden="true" className={`h-3 w-3 rounded-full shrink-0 ${colors[row.level]}`}/><span className="text-sm font-semibold flex-1">{(en?globeNamesEn:globeNames)[row.category]}</span><span className="text-xs text-right max-w-[45%]">{labels[row.level]}</span></div>)}</div>
  <div className="rounded-lg border border-border p-3 space-y-1 text-xs"><p className="flex items-center gap-2 font-semibold"><Phone className="h-4 w-4"/>{en?'Automatic Telfy · Yellow and red':'Telfy automatico · Giallo e rosso'}</p><p>{en?'A new alert or higher level creates a virtual call. The twin reads the event after you answer.':'Una nuova allerta o un livello superiore genera una chiamata virtuale. Il gemello legge l’evento dopo la risposta.'}</p><p className="text-muted-foreground">{en?'Checks with the app open: 60 / 10 / 3 minutes. Source publication and delivery times vary.':'Controlli con app aperta: 60 / 10 / 3 minuti. I tempi delle fonti e di consegna sono variabili.'}</p></div>
  {monitor.data?.feed.fetched_at&&<p className="text-xs text-muted-foreground">{en?'Source checked':'Fonte consultata'}: {new Date(monitor.data.feed.fetched_at).toLocaleString(en?'en-GB':'it-IT')}. {en?'Next device interval':'Prossimo intervallo sul dispositivo'}: {globeIntervalMinutes(monitor.data.level??'unknown')} min.</p>}
  {events.map(e=><article key={e.id} className="border border-border rounded-lg p-3 space-y-2"><h4 className="font-semibold text-sm">{e.title}</h4><p className="text-xs">{labels[e.level]} · {new Date(e.date).toLocaleString(en?'en-GB':'it-IT')}{e.magnitude?` · M${e.magnitude}`:''}</p><a className="text-primary underline text-sm" href={e.url} target="_blank" rel="noopener noreferrer">{en?'Read official GDACS bulletin':'Leggi bollettino ufficiale GDACS'}</a></article>)}
  <p className="text-xs text-muted-foreground">{en?'Source: Global Disaster Awareness and Coordination System (GDACS). Orange global impact is shown as yellow Attention; red as Danger. These are not local civil protection alert levels. Grey means missing coverage. Green does not guarantee safety. Not an earthquake prediction or early warning system.':'Fonte: Global Disaster Awareness and Coordination System (GDACS). Impatto globale arancione mostrato come giallo Attenzione; rosso come Pericolo. Non sono livelli di allerta della Protezione Civile locale. Grigio indica copertura mancante. Verde non garantisce sicurezza. Non prevede terremoti e non è un sistema di allarme precoce.'}</p>
 </section>;
}
