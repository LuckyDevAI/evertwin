import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PhoneCall, PhoneMissed, Save, Clock, Volume2, Vibrate, Bell, Plus, Loader2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/hooks/useLanguage';
import { useUserRole } from '@/hooks/useUserRole';
import { TELFY_MINUTES, validateTelfySchedule } from '@/lib/telfyRules';
import { telfyAction, openTelfyCall, type TelfySettings, type TelfyCall } from '@/lib/telfy';
import telfyIcon from '@/assets/icons3d/telfy.png';
import { toast } from 'sonner';
import { requestNativeTelfyPush } from '@/lib/telfyNative';
import { registerTelfyPushDevice } from '@/lib/telfyPushDevice';
import { ensureNotificationPermission } from '@/lib/backgroundNotify';
import { telfyWordCount, validTelfyText } from '../../supabase/functions/_shared/telfy-catalog';
import TelfyCatalogStatus from '@/components/telfy/TelfyCatalogStatus';
import { TELFY_PREALERT_TIMEOUT_MS } from '@/lib/telfyRinging';
import TelfyAlertSettings from '@/components/telfy/TelfyAlertSettings';
import TelfyVoiceTrial from '@/components/telfy/TelfyVoiceTrial';
import { readTelfyAlertPreferences, validTelfyAlertPreferences, telfyLeadLabel } from '../../supabase/functions/_shared/telfy-alerts';
import { deviceAlertQueryOptions, useDeviceAlertRefresh } from '@/hooks/useDeviceAlertSchedule';

export default function Telfy(){
  const {currentLanguage}=useLanguage();const en=currentLanguage!=='it';const {isAdmin}=useUserRole();const queryClient=useQueryClient();
  const [userId,setUserId]=useState<string|null>(null);const [draft,setDraft]=useState<TelfySettings|null>(null);
  const [busy,setBusy]=useState(false);const [testBusy,setTestBusy]=useState(false);const [text,setText]=useState('');const [source,setSource]=useState('');const [kind,setKind]=useState('battuta');const [archiveOpen,setArchiveOpen]=useState(false);
  const [historyView,setHistoryView]=useState<'all'|'missed'>('all');
  const [historyExpanded,setHistoryExpanded]=useState(false);
  useEffect(()=>{let alive=true;void supabase.auth.getUser().then(({data:{user}})=>{if(alive)setUserId(user?.id??null);});return ()=>{alive=false;};},[]);
  const {data:settings,isLoading,error}=useQuery({queryKey:['telfy-settings',userId],enabled:!!userId,queryFn:async()=>{
    if(!userId)throw new Error('Accesso richiesto');
    const {data,error}=await supabase.from('telfy_settings').select('*').eq('user_id',userId).maybeSingle();if(error)throw error;
    return data??{user_id:userId,enabled:false,days:[1,2,3,4,5,6,7],hour:20,minute:0,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Rome',reminders_enabled:false,sound_enabled:true,vibration_enabled:true,alert_preferences:readTelfyAlertPreferences(null),updated_at:new Date().toISOString()};
  }});
  useEffect(()=>{if(settings)setDraft(settings);},[settings]);
  const {data:history=[],refetch:refreshHistory}=useQuery({queryKey:['telfy-history',userId,historyView],enabled:!!userId,...deviceAlertQueryOptions,queryFn:async()=>{
    if(!userId)return[];
    let query=supabase.from('telfy_calls').select('*').eq('user_id',userId).lte('due_at',new Date().toISOString()).order('due_at',{ascending:false}).limit(50);
    if(historyView==='missed')query=query.in('status',['missed','pending','ringing','snoozed']);
    const {data,error}=await query;if(error)throw error;return data;
  }});
  useDeviceAlertRefresh(refreshHistory,!!userId,[]);
  const {data:usage=[]}=useQuery({queryKey:['telfy-usage',userId],enabled:!!userId,queryFn:async()=>{
    if(!userId)return[];const {data,error}=await supabase.from('telfy_usage').select('*').eq('user_id',userId).order('used_date',{ascending:false}).limit(7);if(error)throw error;return data;
  }});
  const {data:catalog=[]}=useQuery({queryKey:['telfy-catalog',userId],enabled:!!userId&&isAdmin&&archiveOpen,queryFn:async()=>{
    const {data,error}=await supabase.from('telfy_jokes').select('id,text,kind,source').eq('active',true).order('id',{ascending:false}).limit(150);
    if(error)throw error;return data??[];
  }});
  async function save(){
    if(!draft||!userId)return;
    if(!validTelfyAlertPreferences(draft.alert_preferences)){toast.error(en?'Choose up to three different alerts per function':'Scegli fino a tre avvisi diversi per funzione');return;}
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Rome';
    if(!validateTelfySchedule(draft.days,draft.hour,draft.minute)){toast.error(en?'Select at least one day and a valid time':'Scegli almeno un giorno e un orario valido');return;}
    try{new Intl.DateTimeFormat('it',{timeZone:timezone});}catch{toast.error(en?'Invalid time zone':'Fuso orario non valido');return;}
    setBusy(true);const {error}=await supabase.from('telfy_settings').upsert({...draft,user_id:userId,timezone});
    if(error)toast.error(en?'Settings not saved':'Impostazioni non salvate');else{toast.success(en?'Telfy saved':'Telfy salvato');window.dispatchEvent(new Event('telfy:settings'));void queryClient.invalidateQueries({queryKey:['telfy-settings',userId]});}setBusy(false);
  }
  async function test(){setTestBusy(true);try{openTelfyCall(await telfyAction('test'));void queryClient.invalidateQueries({queryKey:['telfy-history',userId]});}catch(e){toast.error(e instanceof Error?e.message:'Errore');}finally{setTestBusy(false);}}
  async function testPrealert(){setTestBusy(true);try{openTelfyCall(await telfyAction('test',undefined,10));}catch(e){toast.error(e instanceof Error?e.message:'Errore');}finally{setTestBusy(false);}}
  async function enablePush(){
    if(!requestNativeTelfyPush()){const allowed=await ensureNotificationPermission();if(!allowed)toast.error(en?'Allow notifications in your device settings':'Consenti le notifiche nelle impostazioni del dispositivo');return;}
    // The system dialog needs a moment before the phone subscription is available.
    for(const wait of [2500,4000,6000]){
      await new Promise(r=>setTimeout(r,wait));
      const status=await registerTelfyPushDevice();
      if(status.registered){
        if(status.enabled===false||status.tokenPresent===false)toast.error(en?'Phone linked, but notifications are off: enable them in Settings → Gemello AGI → Notifications':'Telefono collegato, ma le notifiche sono spente: attivale in Impostazioni → Gemello AGI → Notifiche');
        else toast.success(en?'This phone will receive Telfy calls':'Questo telefono riceverà le chiamate Telfy');
        return;
      }
    }
    toast.error(en?'This phone is not registered for notifications yet: reopen the app and try again':'Questo telefono non risulta ancora iscritto alle notifiche: riapri l’app e riprova');
  }
  async function addJoke(){
    if(!validTelfyText(text)){toast.error(en?'Maximum 190 words':'Massimo 190 parole');return;}setBusy(true);
    const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token){setBusy(false);return;}
    const {data,error}=await supabase.functions.invoke('telfy',{body:{action:'add_joke',text,source,kind,language:en?'en':'it'},headers:{Authorization:`Bearer ${session.access_token}`}});
    if(error||!data?.success)toast.error(en?'Joke not saved':'Battuta non salvata');else{setText('');setSource('');toast.success(en?'Archive updated':'Archivio aggiornato');void queryClient.invalidateQueries({queryKey:['telfy-catalog',userId]});}setBusy(false);
  }
  const missed=(call:TelfyCall)=>call.status==='missed'||(call.lead_minutes>0&&['pending','ringing','snoozed'].includes(call.status)&&Date.now()-new Date(call.due_at).getTime()>=TELFY_PREALERT_TIMEOUT_MS);
  const status=(call:TelfyCall)=>missed(call)?(en?'Missed':'Persa'):({completed:en?'Completed':'Conclusa',answered:en?'Answered':'Risposta',snoozed:en?'Call back in 20 min':'Rinvio di 20 min',pending:en?'Scheduled':'Programmata',ringing:en?'Incoming':'In arrivo',cancelled:en?'Cancelled':'Annullata'}[call.status]??call.status);
  const historyTitle=(call:TelfyCall)=>call.lead_minutes>0?`${en?'Prealert':'Preavviso'} · ${telfyLeadLabel(call.lead_minutes,en)}`:call.kind==='reminder'?(en?'Reminder':'Promemoria'):call.kind==='test'?(en?'Test call':'Chiamata di prova'):(en?'Daily joke':'Battuta del giorno');
  const visibleHistory=historyView==='missed'?history.filter(missed):history;
  const shownHistory=historyExpanded?visibleHistory:visibleHistory.slice(0,5);
  if(error)return <div className="py-8 text-center"><p>{en?'Telfy could not load':'Telfy non si è caricato'}</p><Button variant="outline" className="mt-4" onClick={()=>void queryClient.invalidateQueries({queryKey:['telfy-settings',userId]})}>{en?'Retry':'Riprova'}</Button></div>;
  if(isLoading||!draft)return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary"/></div>;
  const days=en?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
  return <div className="mx-auto w-full max-w-2xl space-y-8 pb-8">
    <header className="flex items-center gap-4"><img src={telfyIcon} width={88} height={88} alt="" className="h-20 w-20 shrink-0 object-contain"/><div><h2 className="font-display text-3xl font-bold">TELFY</h2><p className="text-muted-foreground">{en?'Call from your twin':'Chiamata dal tuo Gemello'}</p></div></header>
    <section className="space-y-3 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-4"><Label htmlFor="telfy-enabled" className="text-base font-semibold">{en?'Daily joke':'Battuta del giorno'}</Label><Switch id="telfy-enabled" checked={draft.enabled} onCheckedChange={enabled=>setDraft({...draft,enabled})}/></div>
      <fieldset className="space-y-1.5"><legend className="text-sm font-medium">{en?'Days':'Giorni'}</legend><div className="grid grid-cols-7 gap-1">{days.map((day,index)=><Button key={day} variant={draft.days.includes(index+1)?'default':'outline'} aria-pressed={draft.days.includes(index+1)} className="h-9 min-w-0 px-1 text-xs" onClick={()=>setDraft({...draft,days:draft.days.includes(index+1)?draft.days.filter(n=>n!==index+1):[...draft.days,index+1].sort((a,b)=>a-b)})}>{day}</Button>)}</div></fieldset>
      <div className="space-y-1.5"><Label className="flex items-center gap-2"><Clock className="h-4 w-4"/>{en?'Time · 24 hours':'Orario · 24 ore'}</Label><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"><Select value={String(draft.hour)} onValueChange={value=>setDraft({...draft,hour:Number(value)})}><SelectTrigger className="h-9" aria-label={en?'Hour':'Ora'}><SelectValue/></SelectTrigger><SelectContent>{Array.from({length:24},(_,n)=><SelectItem key={n} value={String(n)}>{String(n).padStart(2,'0')}</SelectItem>)}</SelectContent></Select><span className="text-2xl">:</span><Select value={String(draft.minute)} onValueChange={value=>setDraft({...draft,minute:Number(value)})}><SelectTrigger className="h-9" aria-label={en?'Minutes':'Minuti'}><SelectValue/></SelectTrigger><SelectContent>{TELFY_MINUTES.map(n=><SelectItem key={n} value={String(n)}>{String(n).padStart(2,'0')}</SelectItem>)}</SelectContent></Select></div></div>
    </section>
    <section className="space-y-3 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-4"><Label htmlFor="telfy-reminders" className="flex items-center gap-2"><Bell className="h-4 w-4"/>{en?'Calls for my alerts':'Chiamate per i miei avvisi'}</Label><Switch id="telfy-reminders" checked={draft.reminders_enabled} onCheckedChange={reminders_enabled=>setDraft({...draft,reminders_enabled})}/></div>
      <p className="text-sm text-muted-foreground">{en?'Reminders · Agenda AI · My Calendar · Routines · Alarms · Timer':'Promemoria · Agenda AI · Mio Calendario · Routine · Sveglie · Timer'}</p>
      <div className="flex items-center justify-between gap-4"><Label htmlFor="telfy-sound" className="flex items-center gap-2"><Volume2 className="h-4 w-4"/>{en?'Ringtone':'Suoneria'}</Label><Switch id="telfy-sound" checked={draft.sound_enabled} onCheckedChange={sound_enabled=>setDraft({...draft,sound_enabled})}/></div>
      <div className="flex items-center justify-between gap-4"><Label htmlFor="telfy-vibration" className="flex items-center gap-2"><Vibrate className="h-4 w-4"/>{en?'Vibration':'Vibrazione'}</Label><Switch id="telfy-vibration" checked={draft.vibration_enabled} onCheckedChange={vibration_enabled=>setDraft({...draft,vibration_enabled})}/></div>
    </section>
    <TelfyAlertSettings value={readTelfyAlertPreferences(draft.alert_preferences)} onChange={alert_preferences=>setDraft({...draft,alert_preferences})} en={en}/>
    {userId&&<TelfyVoiceTrial key={userId} userId={userId} en={en}/>}
    <Button variant="outline" className="h-12 w-full" onClick={()=>void enablePush()}><Bell className="mr-2 h-4 w-4"/>{en?'Allow Telfy notifications':'Consenti notifiche Telfy'}</Button>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Button className="h-12" disabled={busy} onClick={()=>void save()}>{busy?<Loader2 className="mr-2 h-4 w-4 animate-spin"/>:<Save className="mr-2 h-4 w-4"/>}{en?'Save':'Salva'}</Button><Button variant="outline" className="h-12" disabled={testBusy} onClick={()=>void test()}><PhoneCall className="mr-2 h-4 w-4"/>{en?'Try a call':'Prova una chiamata'}</Button></div>
    <Button variant="outline" className="h-12 w-full" disabled={testBusy} onClick={()=>void testPrealert()}><PhoneMissed className="mr-2 h-4 w-4"/>{en?'Try a prealert':'Prova un preavviso'}</Button>
    <section className="space-y-4 border-t border-border pt-5"><h3 className="font-display text-xl font-bold">{en?'Recent calls':'Ultime chiamate'}</h3><div className="grid grid-cols-2 gap-2" role="group" aria-label={en?'Call history':'Storico chiamate'}><Button variant={historyView==='all'?'default':'outline'} aria-pressed={historyView==='all'} onClick={()=>setHistoryView('all')}>{en?'All':'Tutte'}</Button><Button variant={historyView==='missed'?'default':'outline'} aria-pressed={historyView==='missed'} onClick={()=>setHistoryView('missed')}><PhoneMissed className="mr-2 h-4 w-4"/>{en?'Missed':'Perse'}</Button></div>{visibleHistory.length===0?<p className="text-sm text-muted-foreground">{historyView==='missed'?(en?'No missed calls':'Nessuna chiamata persa'):(en?'No calls yet':'Nessuna chiamata ancora')}</p>:<>{shownHistory.map(call=><div key={call.id} className="flex items-center justify-between gap-3 border-b border-border py-1.5"><div className="min-w-0"><p className="truncate text-sm font-medium">{historyTitle(call)}{call.joke_id?` · #${call.joke_id}`:''}</p><p className={`truncate text-xs ${missed(call)?'text-destructive':'text-muted-foreground'}`}>{new Date(call.due_at).toLocaleString(currentLanguage,{dateStyle:'short',timeStyle:'short'})} · {status(call)}{call.lead_minutes>0&&call.event_due_at?` · ${en?'Event':'Evento'} ${new Date(call.event_due_at).toLocaleString(currentLanguage,{dateStyle:'short',timeStyle:'short'})}`:''}</p></div>{['missed','ringing','pending'].includes(call.status)&&new Date(call.due_at).getTime()<=Date.now()?<Button variant="outline" size="icon" aria-label={en?'Answer call':'Rispondi alla chiamata'} onClick={()=>openTelfyCall(call)}><PhoneCall className="h-4 w-4"/></Button>:null}</div>)}</>}{(visibleHistory.length>5||usage.length>0)&&<button type="button" onClick={()=>setHistoryExpanded(e=>!e)} aria-expanded={historyExpanded} className="flex w-full items-center justify-center gap-2 py-2 text-sm text-muted-foreground">{historyExpanded?(en?'Show less':'Mostra meno'):(visibleHistory.length>5?(en?`Show all (${visibleHistory.length})`:`Mostra tutte (${visibleHistory.length})`):(en?'Show all':'Mostra tutte'))}<ChevronDown className={`h-4 w-4 transition-transform ${historyExpanded?'rotate-180':''}`}/></button>}{historyExpanded&&usage.length>0&&<div className="space-y-1.5"><p className="font-display text-base font-bold">{en?'Jokes heard':'Battute ascoltate'}</p>{usage.map(item=><p className="flex justify-between gap-4 text-sm" key={item.used_date}><span>#{item.joke_id}</span><span className="text-muted-foreground">{item.used_date}</span></p>)}</div>}</section>
    {isAdmin&&<section className="space-y-4 border-t border-border pt-5"><TelfyCatalogStatus userId={userId} en={en}/><Button variant="outline" onClick={()=>setArchiveOpen(!archiveOpen)}><Plus className="mr-2 h-4 w-4"/>{en?'Archive':'Archivio'}</Button>{archiveOpen&&<div className="space-y-3"><Label htmlFor="telfy-joke">{en?'Original or authorised text':'Testo originale o autorizzato'}</Label><Textarea id="telfy-joke" value={text} onChange={event=>setText(event.target.value)} rows={4} aria-describedby="telfy-word-count"/><p id="telfy-word-count" className={telfyWordCount(text)>190?'text-sm text-destructive':'text-sm text-muted-foreground'}>{telfyWordCount(text)} / 190 {en?'words':'parole'}</p><Select value={kind} onValueChange={setKind}><SelectTrigger aria-label={en?'Type':'Tipo'}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="barzelletta">{en?'Joke':'Barzelletta'}</SelectItem><SelectItem value="battuta">{en?'One-liner':'Battuta'}</SelectItem><SelectItem value="freddura">{en?'Pun':'Freddura'}</SelectItem></SelectContent></Select><Label htmlFor="telfy-source">{en?'Source / permission':'Fonte / autorizzazione'}</Label><Input id="telfy-source" value={source} onChange={event=>setSource(event.target.value)} maxLength={300}/><Button disabled={busy||!validTelfyText(text)} onClick={()=>void addJoke()}>{en?'Add joke':'Aggiungi battuta'}</Button><div className="divide-y divide-border" aria-label={en?'Joke catalog':'Catalogo battute'}>{catalog.map(joke=><article key={joke.id} className="space-y-2 py-4"><p className="text-sm text-muted-foreground">#{joke.id} · {joke.kind} · {joke.source}</p><p className="whitespace-pre-wrap break-words text-sm">{joke.text}</p></article>)}</div></div>}</section>}
  </div>;
}