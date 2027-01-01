import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, LockKeyhole, CalendarDays, Check, RotateCcw, BookOpen, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { notifyDeviceAlertsChanged } from '@/lib/deviceAlertSchedule';
import { organizerConfig, type PersonalFeature, type ChecklistItem, type Field, checklistFromText, resetChecklist, readingProgress, countdownParts, nextBillDate, nextWatering, localInput, weekMonday, lastValidPage } from '@/lib/personalOrganizers';
import PlacesMap from './PlacesMap';

type Row = { id:string; user_id:string; title:string; notes:string; created_at:string; [key:string]:any };
type Table = 'personal_restaurants'|'personal_countdowns'|'watchlist_items'|'gratitude_entries'|'personal_bills'|'favorite_places'|'personal_plants'|'personal_books'|'favorite_team_matches'|'weekly_meals'|'personal_checklists';
const pageSize=20;
export default function PersonalOrganizer({feature,userId}:{feature:PersonalFeature;userId:string}) {
 const cfg=organizerConfig[feature]; const table=cfg.table as Table;
 const {currentLanguage}=useLanguage(); const it=currentLanguage==='it'; const text=(a:string,b:string)=>it?a:b;
 const [params,setParams]=useSearchParams();
 const rawPage=Number(params.get('personalPage'));const page=Number.isFinite(rawPage)?Math.max(0,Math.floor(rawPage)):0; const search=params.get('personalSearch')||'';
 const week=params.get('personalWeek')||weekMonday(new Date().toLocaleDateString('sv-SE'));
 const month=params.get('personalMonth')||'';
 const changeParam=(key:string,value:string)=>setParams(p=>{const n=new URLSearchParams(p);value?n.set(key,value):n.delete(key);if(key!=='personalPage')n.delete('personalPage');return n;},{replace:true});
 const client=useQueryClient();
 const queryKey=['personal-organizer',userId,feature,page,search,week,month];
 const [editor,setEditor]=useState<Partial<Row>|null>(null);const [draft,setDraft]=useState<Record<string,any>>({});
 const [pendingChecks,setPendingChecks]=useState<Record<string,ChecklistItem[]>>({});
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{if(feature!=='countdown')return;const id=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(id);},[feature]);
 const list=useQuery({queryKey,enabled:!!userId,queryFn:async()=>{
  let query=supabase.from(table).select('*',{count:'exact'}).eq('user_id',userId).order('created_at',{ascending:false}).order('id');
  if(search)query=query.ilike('title',`%${search}%`);
  if(feature==='menu')query=query.filter('week_start','eq',week);
  if(feature==='gratitude' && /^\d{4}-\d{2}$/.test(month)) { const [y,m]=month.split('-').map(Number);query=query.gte('entry_date',month+'-01').lt('entry_date',`${m===12?y+1:y}-${String(m===12?1:m+1).padStart(2,'0')}-01`); }
  const rows:Row[]=[];let total=0;
  while(rows.length<pageSize){
   const {data,error,count}=await query.range(page*pageSize+rows.length,page*pageSize+pageSize-1);
   if(error)throw error;const batch=(data||[]) as unknown as Row[];total=count??total;rows.push(...batch);
   if(batch.length===0||page*pageSize+rows.length>=total)break;
  }
  return {rows,count:total};
 },refetchOnWindowFocus:true,refetchInterval:300000});
 useEffect(()=>{if(list.data&&!list.isFetching){const valid=lastValidPage(page,list.data.count,pageSize);if(valid!==page)changeParam('personalPage',String(valid));}},[list.data,list.isFetching,page]);
 const totals=useQuery({queryKey:['personal-bill-totals',userId],enabled:feature==='bills'&&!!userId,queryFn:async()=>{const {data,error}=await supabase.rpc('personal_bill_totals');if(error)throw error;return data as {monthly_cents:number;yearly_cents:number};}});
 const refresh=()=>{void client.invalidateQueries({queryKey:['personal-organizer',userId]});void client.invalidateQueries({queryKey:['personal-bill-totals',userId]});void client.invalidateQueries({queryKey:['reminders']});void client.invalidateQueries({queryKey:['active-reminders']});notifyDeviceAlertsChanged();};
 const save=useMutation({mutationFn:async(payload:Record<string,any>)=>{
  const {data,error}=editor?.id?await supabase.from(table).update(payload as never).eq('user_id',userId).eq('id',editor.id).select('id').single():await supabase.from(table).insert({...payload,user_id:userId} as never).select('id').single();
  if(error)throw error;return data;
 },onSuccess:()=>{refresh();setEditor(null);toast.success(text('Salvato nel tuo account','Saved to your account'));},onError:()=>toast.error(text('Salvataggio non riuscito. Controlla i campi e, per gli avvisi, il tuo piano attivo.','Could not save. Check fields and your active plan for reminders.'))});
 const action=useMutation({mutationFn:async({row,patch,remove}:{row:Row;patch?:Record<string,any>;remove?:boolean})=>{
  const {data,error}=remove?await supabase.from(table).delete().eq('user_id',userId).eq('id',row.id).select('id').single():await supabase.from(table).update(patch as never).eq('user_id',userId).eq('id',row.id).select('id').single();if(error)throw error;return data;
 },onSuccess:refresh,onError:()=>toast.error(text('Modifica non riuscita. Riprova.','Update failed. Please retry.'))});
 const transfer=useMutation({mutationFn:async()=>{const {data,error}=await supabase.rpc('weekly_menu_to_grocery',{_week:week});if(error)throw error;return data;},onSuccess:n=>{void client.invalidateQueries({queryKey:['grocery']});toast.success(text(`${n} ingredienti aggiunti alla Spesa`,`${n} ingredients added to Grocery`));},onError:()=>toast.error(text('Invio alla Spesa non riuscito','Could not send to Grocery'))});
 const updateChecklist=(row:Row,items:ChecklistItem[])=>{
  setPendingChecks(old=>({...old,[row.id]:items}));
  action.mutate({row,patch:{items}},{onSettled:async()=>{
   await client.invalidateQueries({queryKey:['personal-organizer',userId]});
   setPendingChecks(old=>{const next={...old};delete next[row.id];return next;});
  }});
 };
 const openEditor=(row?:Row,preset?:string[])=>{
  const values:Record<string,any>={title:row?.title||'',notes:row?.notes||''};
  for(const f of cfg.fields) {
   const value=row?.[f.key];
   values[f.key]=f.type==='datetime-local'?localInput(value||((f.required)?new Date().toISOString():''),f.type):f.key==='items'?((value as ChecklistItem[]|undefined)?.map(x=>x.text).join('\n')||preset?.join('\n')||''):f.key==='ingredients'?(value||[]).join('\n'):value??f.default??(f.type==='checkbox'?false:f.type==='select'?f.options?.[0][0]:f.type==='date'?(f.key==='week_start'?week:new Date().toLocaleDateString('sv-SE')):'');
  }
  setDraft(values);setEditor(row||{});
 };
 const submit=(event:React.FormEvent)=>{
  event.preventDefault();const payload:Record<string,any>={title:draft.title.trim(),notes:draft.notes.trim()};
  for(const f of cfg.fields) {const v=draft[f.key];payload[f.key]=f.type==='datetime-local'?(v?new Date(v).toISOString():null):f.key==='items'?checklistFromText(v,editor?.items||[]):f.key==='ingredients'?[...new Set(v.split('\n').map((s:string)=>s.trim()).filter(Boolean))]:f.type==='number'||f.key==='weekday'?Number(v):f.type==='checkbox'?!!v:v;}
  if(feature==='books'&&payload.pages_read>payload.pages_total){toast.error(text('Le pagine lette non possono superare il totale','Read pages cannot exceed total pages'));return;}
  if(feature==='bills')payload.amount_cents=Math.round(Number(draft.amount_cents)*100);
  if(feature==='menu' && payload.week_start!==weekMonday(payload.week_start)){toast.error(text('Scegli il lunedì della settimana','Choose the Monday of the week'));return;}
  if(feature==='checklists'&&(payload.items.length===0||payload.items.length>200)){toast.error(text('Inserisci da 1 a 200 elementi','Enter 1 to 200 items'));return;}
  save.mutate(payload);
 };
 const rows=useMemo(()=>(list.data?.rows||[]).map(row=>pendingChecks[row.id]?{...row,items:pendingChecks[row.id]}:row),[list.data,pendingChecks]);const money=(cents:number)=>new Intl.NumberFormat(currentLanguage,{style:'currency',currency:'EUR'}).format(cents/100);
 const date=(s:string)=>new Date(s.length===10?s+'T12:00:00':s).toLocaleString(currentLanguage,s.length===10?{dateStyle:'medium'}:{dateStyle:'medium',timeStyle:'short'});
 const mapPoints=useMemo(()=>rows.map(r=>({id:r.id,title:r.title,latitude:r.latitude,longitude:r.longitude})),[rows]);
 const field=(f:Field)=>{
  const label=text(f.it,f.en);const id=`personal-${feature}-${f.key}`;
  if(f.type==='checkbox')return <label key={f.key} htmlFor={id} className="flex items-center gap-3 min-h-11 text-sm"><input id={id} type="checkbox" checked={!!draft[f.key]} onChange={e=>setDraft(d=>({...d,[f.key]:e.target.checked}))} />{label}</label>;
  return <div key={f.key} className="space-y-1"><label htmlFor={id} className="text-sm font-medium">{label}</label>{f.type==='textarea'?<Textarea id={id} required={f.required} maxLength={10000} value={draft[f.key]??''} onChange={e=>setDraft(d=>({...d,[f.key]:e.target.value}))} rows={3} />:f.type==='select'?<select id={id} value={draft[f.key]??''} onChange={e=>setDraft(d=>({...d,[f.key]:e.target.value}))} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">{f.options?.map(([value,a,b])=><option key={value} value={value}>{text(a,b)}</option>)}</select>:<Input id={id} type={f.type||'text'} required={f.required} min={f.min} max={f.max} step={f.key==='amount_cents'?'0.01':['latitude','longitude'].includes(f.key)?'any':f.type==='number'?1:undefined} maxLength={200} value={draft[f.key]??''} onChange={e=>setDraft(d=>({...d,[f.key]:e.target.value}))} />}</div>;
 };
 // Bills use integer cents on the server and euros only in the editing draft.
 const editRow=(row:Row)=>{openEditor(row);if(feature==='bills')setDraft(d=>({...d,amount_cents:row.amount_cents/100}));};
 return <section className="mx-auto w-full max-w-3xl space-y-5 pb-32" data-testid={`personal-${feature}`}>
  <header className="flex flex-wrap items-start justify-between gap-3"><div className="space-y-1"><h2 className="text-xl font-bold">{text(cfg.it,cfg.en)}</h2><p className="text-sm text-muted-foreground">{cfg.description[it?0:1]}</p></div><Button onClick={()=>openEditor()}><Plus className="mr-2 h-4 w-4" />{text('Aggiungi','Add')}</Button></header>
  <p className="flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="h-4 w-4" />{text('Privato · salvato nel tuo account · sincronizzato ogni 5 minuti e al ritorno','Private · saved to your account · synced every 5 minutes and on return')}</p>
  {editor && <form onSubmit={submit} className="space-y-4 rounded-xl border border-primary/30 bg-card p-4">
   <h3 className="font-semibold">{editor.id?text('Modifica','Edit'):text('Nuova voce','New entry')}</h3>
   <div><label htmlFor={`personal-${feature}-title`} className="text-sm font-medium">{feature==='team'?text('La tua squadra','Your team'):text('Titolo / Nome','Title / Name')}</label><Input id={`personal-${feature}-title`} required maxLength={200} value={draft.title} onChange={e=>setDraft(d=>({...d,title:e.target.value}))} /></div>
   <div className="grid gap-4 sm:grid-cols-2">{cfg.fields.map(field)}</div>
   {feature==='places'&&<PlacesMap points={Number.isFinite(Number(draft.latitude))&&draft.latitude!==''&&draft.longitude!==''?[{id:'draft',title:draft.title||text('Nuovo luogo','New place'),latitude:Number(draft.latitude),longitude:Number(draft.longitude)}]:[]} onPick={(latitude,longitude)=>setDraft(d=>({...d,latitude,longitude}))} />}
   <div><label htmlFor={`personal-${feature}-notes`} className="text-sm font-medium">{text('Note e ricordi','Notes and memories')}</label><Textarea id={`personal-${feature}-notes`} maxLength={10000} rows={3} value={draft.notes} onChange={e=>setDraft(d=>({...d,notes:e.target.value}))} /></div>
   {cfg.fields.some(f=>f.key==='reminder_at'||f.key==='reminder_enabled')&&<p className="text-xs text-muted-foreground">{text('Gli avvisi facoltativi usano Promemoria e le impostazioni Telfy. Richiedono un piano attivo e notifiche consentite.','Optional alerts use Reminders and your Telfy settings. They require an active plan and notification permission.')}</p>}
   <div className="flex gap-3"><Button type="submit" disabled={save.isPending}>{save.isPending?text('Salvataggio…','Saving…'):text('Salva','Save')}</Button><Button type="button" variant="outline" onClick={()=>setEditor(null)}>{text('Annulla','Cancel')}</Button></div>
  </form>}
  <Input aria-label={text('Cerca nelle tue voci','Search your entries')} placeholder={text('Cerca nelle tue voci…','Search your entries…')} value={search} onChange={e=>changeParam('personalSearch',e.target.value)} />
  {feature==='gratitude'&&<label className="block text-sm">{text('Rileggi per mese','Browse by month')}<Input type="month" value={month} onChange={e=>changeParam('personalMonth',e.target.value)} /></label>}
  {feature==='menu'&&<div className="space-y-3"><label className="text-sm">{text('Settimana dal lunedì','Week starting Monday')}<Input type="date" value={week} onChange={e=>changeParam('personalWeek',weekMonday(e.target.value||new Date().toLocaleDateString('sv-SE')))} /></label><Button onClick={()=>transfer.mutate()} disabled={transfer.isPending||list.isLoading}>{text('Invia ingredienti alla Spesa','Send ingredients to Grocery')}</Button><Link to="/home?tab=grocery" className="ml-3 text-sm text-primary underline">{text('Apri Spesa','Open Grocery')}</Link></div>}
  {feature==='bills'&&(totals.isError?<p role="alert">{text('Totali non disponibili','Totals unavailable')}</p>:totals.data&&<div className="grid grid-cols-2 gap-3"><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{text('Stima mensile','Monthly estimate')}</p><strong className="text-xl">{money(totals.data.monthly_cents)}</strong></div><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">{text('Stima annuale','Yearly estimate')}</p><strong className="text-xl">{money(totals.data.yearly_cents)}</strong></div><p className="col-span-2 text-xs text-muted-foreground">{text('Totali di tutte le spese, anche fuori da questa pagina. Le settimane sono stimate su 52 all’anno.','Totals include all bills, not only this page. Weekly bills assume 52 weeks per year.')}</p></div>)}
  {feature==='checklists'&&!editor&&<div className="flex flex-wrap gap-2">{[[text('Valigia weekend','Weekend bag'),text('Documenti\nCaricabatterie\nVestiti\nSpazzolino','Documents\nCharger\nClothes\nToothbrush')],[text('Vacanza mare','Beach holiday'),text('Costume\nAsciugamano\nCrema solare\nDocumenti','Swimwear\nTowel\nSunscreen\nDocuments')],[text('Prima di uscire','Before leaving'),text('Chiavi\nFinestre\nLuci\nDocumenti','Keys\nWindows\nLights\nDocuments')]].map(([name,items])=><Button key={name} variant="outline" onClick={()=>{openEditor(undefined,items.split('\n'));setDraft(d=>({...d,title:name}));}}>{name}</Button>)}</div>}
  {list.isLoading?<p role="status">{text('Caricamento…','Loading…')}</p>:list.isError?<div role="alert" className="space-y-2"><p>{text('Non riesco a leggere le tue voci. Riprova.','Could not load your entries. Please retry.')}</p><Button variant="outline" onClick={()=>list.refetch()}>{text('Riprova','Retry')}</Button></div>:<>
   {feature==='places'&&rows.length>0&&<><PlacesMap points={mapPoints} /><p className="text-xs text-muted-foreground">{text('La mappa mostra i luoghi di questa pagina.','Map shows places on this page.')}</p></>}
   {feature==='menu'&&<div className="grid gap-2 sm:grid-cols-2">{Array.from({length:7},(_,day)=>{const monday=new Date(week+'T12:00:00');monday.setDate(monday.getDate()+day);return <div key={day} className="rounded-xl border bg-card p-3"><h3 className="font-semibold">{monday.toLocaleDateString(currentLanguage,{weekday:'long'})}</h3>{['lunch','dinner'].map(slot=><p key={slot} className="text-sm"><span className="text-muted-foreground">{slot==='lunch'?text('Pranzo','Lunch'):text('Cena','Dinner')}: </span>{rows.find(r=>r.weekday===day&&r.meal_slot===slot)?.title||'—'}</p>)}</div>;})}</div>}
   {rows.length===0&&<div className="rounded-xl border border-dashed p-8 text-center"><CalendarDays className="mx-auto mb-3 h-8 w-8 text-primary" /><p>{text('Nessuna voce. Aggiungi la prima.','No entries. Add your first one.')}</p></div>}
   <div className="space-y-3">{rows.map(row=><article key={row.id} className="space-y-3 rounded-xl border border-border bg-card p-4" data-testid={`personal-entry-${row.id}`}>
    <div className="flex items-start gap-2"><h3 className="min-w-0 flex-1 break-words font-semibold">{row.title}</h3><Button variant="ghost" size="icon" aria-label={`${text('Modifica','Edit')} ${row.title}`} disabled={action.isPending||!!pendingChecks[row.id]} onClick={()=>editRow(row)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`${text('Elimina','Delete')} ${row.title}`} disabled={action.isPending||!!pendingChecks[row.id]} onClick={()=>{if(window.confirm(text('Eliminare questa voce definitivamente?','Permanently delete this entry?')))action.mutate({row,remove:true});}}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>
    {feature==='countdown'&&<><p className="text-sm text-muted-foreground">{date(row.event_at)}</p><div className="grid grid-cols-4 gap-2">{Object.entries(countdownParts(row.event_at,now)).map(([unit,n],i)=><div key={unit} className="rounded-lg bg-primary/10 p-2 text-center"><strong className="text-2xl tabular-nums">{n}</strong><p className="text-xs">{[text('giorni','days'),text('ore','hours'),text('min','min'),text('sec','sec')][i]}</p></div>)}</div>{Date.parse(row.event_at)<=now&&<p>{text('Evento raggiunto','Event reached')}</p>}</>}
    {feature==='restaurants'&&<><p className="text-sm">{[row.city,row.address].filter(Boolean).join(' · ')}</p>{row.cuisine&&<p className="text-sm">{text('Cucina','Cuisine')}: {row.cuisine}</p>}{row.favorite_dishes&&<p className="whitespace-pre-wrap break-words text-sm">{text('Piatti preferiti','Favorite dishes')}: {row.favorite_dishes}</p>}{row.rating>0&&<p aria-label={`${text('Valutazione','Rating')}: ${row.rating}/5`}>{'★'.repeat(row.rating)}</p>}</>}
    {feature==='watchlist'&&<><p className="text-sm">{row.kind==='film'?'Film':text('Serie TV','TV series')} · {statusLabel(row.status,it)} · {'★'.repeat(row.rating)}</p>{row.kind==='series'&&<p className="text-sm">{text('Stagione','Season')} {row.season} · {text('Episodio','Episode')} {row.episode}</p>}{row.release_at&&<p>{text('Uscita','Release')}: {date(row.release_at)}</p>}<Button variant="outline" disabled={action.isPending} onClick={()=>action.mutate({row,patch:{status:row.status==='planned'?'progress':row.status==='progress'?'done':'planned'}})}>{text('Cambia stato','Change status')}</Button></>}
    {feature==='gratitude'&&<><p className="text-sm text-muted-foreground">{date(row.entry_date)}</p><ul className="space-y-2">{[row.moment_one,row.moment_two,row.moment_three].filter(Boolean).map((moment,i)=><li key={i} className="whitespace-pre-wrap break-words">✦ {moment}</li>)}</ul></>}
    {feature==='bills'&&<><p className="text-lg font-semibold">{money(row.amount_cents)} <span className="text-sm font-normal">· {cfg.fields.find(f=>f.key==='billing_interval')?.options?.find(o=>o[0]===row.billing_interval)?.[it?1:2]}</span></p><p>{text('Prossima scadenza','Next due')}: {date(row.due_at)}</p><Button variant="outline" disabled={action.isPending} onClick={()=>{const due_at=nextBillDate(row.due_at,row.billing_interval);const lead=row.reminder_at?Date.parse(row.due_at)-Date.parse(row.reminder_at):null;action.mutate({row,patch:{due_at,reminder_at:lead===null?null:new Date(Date.parse(due_at)-lead).toISOString()}});}}>{text('Pagata · passa alla prossima scadenza','Paid · move to next due date')}</Button></>}
    {feature==='places'&&<p className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4" />{row.city} · {row.latitude}, {row.longitude}</p>}
    {feature==='plants'&&<><p>{row.exposure}</p><p className="text-sm">{text('Prossima annaffiatura','Next watering')}: {date(nextWatering(row.last_watered_at,row.watering_days))}</p><Button variant="outline" disabled={action.isPending} onClick={()=>action.mutate({row,patch:{last_watered_at:new Date().toISOString()}})}>{text('Annaffiata adesso','Watered now')}</Button></>}
    {feature==='books'&&<><p className="text-sm">{row.author} · {statusLabel(row.status,it)} · {'★'.repeat(row.rating)}</p><Progress value={readingProgress(row.pages_read,row.pages_total)} aria-label={text('Avanzamento lettura','Reading progress')} /><p className="text-sm">{row.pages_read}/{row.pages_total} {text('pagine','pages')} · {readingProgress(row.pages_read,row.pages_total)}%</p>{row.quotation&&<blockquote className="border-l-2 border-primary pl-3 italic whitespace-pre-wrap">{row.quotation}</blockquote>}</>}
    {feature==='team'&&<><p>{row.sport} · {row.opponent} · {date(row.match_at)}</p>{row.result&&<p>{text('Risultato','Score')}: {row.result}</p>}{row.standings&&<p>{text('Classifica','Standings')}: {row.standings}</p>}</>}
    {feature==='menu'&&<p className="text-sm">{row.ingredients.join(' · ')}</p>}
    {feature==='checklists'&&<><p className="text-sm text-muted-foreground">{row.items.filter((x:ChecklistItem)=>x.done).length}/{row.items.length}</p>{row.items.map((item:ChecklistItem)=><label key={item.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={item.done} disabled={action.isPending||!!pendingChecks[row.id]} onChange={()=>updateChecklist(row,row.items.map((x:ChecklistItem)=>x.id===item.id?{...x,done:!x.done}:x))} /><span className={item.done?'line-through text-muted-foreground':'break-words'}>{item.text}</span></label>)}<Button variant="outline" disabled={action.isPending||!!pendingChecks[row.id]} onClick={()=>updateChecklist(row,resetChecklist(row.items))}><RotateCcw className="mr-2 h-4 w-4" />{text('Azzera spunte','Reset checks')}</Button></>}
    {row.notes&&<p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{row.notes}</p>}
    {(row.reminder_at||row.reminder_enabled)&&<p className="text-xs text-primary">{text('Avviso collegato a Promemoria','Linked to Reminders')}</p>}
   </article>)}</div>
   {list.data&&(page>0||list.data.count>pageSize)&&<nav aria-label={text('Pagine delle voci','Entry pages')} className="flex items-center justify-between gap-2"><Button variant="outline" disabled={page===0} onClick={()=>changeParam('personalPage',String(page-1))}>{text('Precedente','Previous')}</Button><span>{page+1}/{Math.max(1,Math.ceil(list.data.count/pageSize))}</span><Button variant="outline" disabled={(page+1)*pageSize>=list.data.count} onClick={()=>changeParam('personalPage',String(page+1))}>{text('Successiva','Next')}</Button></nav>}
  </>}
 </section>;
}
function statusLabel(status:string,it:boolean) {return ({planned:it?'Da iniziare':'Planned',progress:it?'In corso':'In progress',done:it?'Completato':'Completed',buy:it?'Da acquistare':'To buy'})[status]||status;}
