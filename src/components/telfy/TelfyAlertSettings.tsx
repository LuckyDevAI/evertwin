import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TELFY_ALERT_CATEGORIES, telfyLeadLabel, type TelfyAlertCategory, type TelfyAlertPreferences } from '../../../supabase/functions/_shared/telfy-alerts';

export default function TelfyAlertSettings({value,onChange,en}:{value:TelfyAlertPreferences;onChange:(value:TelfyAlertPreferences)=>void;en:boolean}) {
  const [open,setOpen]=useState(false);
  const [category,setCategory]=useState<TelfyAlertCategory>('calendar');
  const labels:Record<TelfyAlertCategory,string>={calendar:en?'My Calendar':'Mio Calendario',reminder:en?'Reminders':'Promemoria',agenda:'Agenda AI',routine:en?'Routines':'Routine',alarm:en?'Alarms':'Sveglie',timer:'Timer',joke:en?'Daily joke':'Battuta del giorno'};
  const slots=Array.from({length:3},(_,index)=>value[category][index]??null);
  const update=(index:number,offset:number|null)=>{
    const next=[...slots];next[index]=offset;
    onChange({...value,[category]:next.filter((n):n is number=>n!==null)});
  };
  const activeCount=TELFY_ALERT_CATEGORIES.reduce((sum,key)=>sum+value[key].length,0);
  return <section className="space-y-3 border-t border-border pt-5">
    <button type="button" onClick={()=>setOpen(o=>!o)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 text-left">
      <span className="font-display text-xl font-bold">{en?'Telfy alerts':'Avvisi Telfy'}</span>
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {activeCount>0&&(en?`${activeCount} active`:`${activeCount} attivi`)}
        <ChevronDown className={`h-5 w-5 transition-transform ${open?'rotate-180':''}`}/>
      </span>
    </button>
    {!open&&<dl className="divide-y divide-border">{TELFY_ALERT_CATEGORIES.map(key=><div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-3 py-2 text-sm"><dt className="font-medium">{labels[key]}</dt><dd className="text-right text-muted-foreground">{value[key].length?value[key].map(n=>telfyLeadLabel(n,en)).join(' · '):(en?'None':'Nessuno')}</dd></div>)}</dl>}
    {open&&<>
    <div className="space-y-2"><Label htmlFor="telfy-alert-category">{en?'Function':'Funzione'}</Label><Select value={category} onValueChange={key=>setCategory(key as TelfyAlertCategory)}><SelectTrigger id="telfy-alert-category" className="h-12"><SelectValue/></SelectTrigger><SelectContent>{TELFY_ALERT_CATEGORIES.map(key=><SelectItem key={key} value={key}>{labels[key]}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-4">{slots.map((offset,index)=>{
      const hours=offset===null?0:Math.floor(offset/60),minutes=offset===null?0:offset%60;
      const duplicate=(candidate:number)=>slots.some((n,i)=>i!==index&&n===candidate);
      return <fieldset key={`${category}:${index}`} className="space-y-2"><legend className="mb-2 text-sm font-semibold">{en?'Alert':'Avviso'} {index+1}</legend>
        <Select value={offset===null?'none':offset===0?'exact':'before'} onValueChange={mode=>{
          if(mode==='none')update(index,null);
          else if(mode==='exact')update(index,0);
          else {const next=Array.from({length:category==='calendar'?144:143},(_,n)=>(n+1)*10).find(n=>!duplicate(n));if(next!==undefined)update(index,next);}
        }}><SelectTrigger className="h-12" aria-label={`${labels[category]} · ${en?'Alert':'Avviso'} ${index+1}`}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="none">{en?'None':'Nessuno'}</SelectItem><SelectItem value="exact" disabled={duplicate(0)}>{en?'At event time':'All’ora esatta'}</SelectItem><SelectItem value="before">{en?'Before the event':'Prima dell’evento'}</SelectItem></SelectContent></Select>
        {offset!==null&&offset>0&&<div className="grid grid-cols-2 gap-3"><div className="min-w-0 space-y-1"><Label className="text-xs">{en?'Hours before':'Ore prima'}</Label><Select value={String(hours)} onValueChange={n=>update(index,Number(n)*60+(Number(n)===24?0:minutes))}><SelectTrigger className="h-12" aria-label={`${labels[category]} · ${en?'Hours':'Ore'} ${index+1}`}><SelectValue/></SelectTrigger><SelectContent>{Array.from({length:category==='calendar'?25:24},(_,n)=><SelectItem key={n} value={String(n)} disabled={(n===0&&minutes===0)||duplicate(n*60+(n===24?0:minutes))}>{String(n).padStart(2,'0')}</SelectItem>)}</SelectContent></Select></div><div className="min-w-0 space-y-1"><Label className="text-xs">{en?'Minutes before':'Minuti prima'}</Label><Select value={String(minutes)} onValueChange={n=>update(index,hours*60+Number(n))}><SelectTrigger className="h-12" aria-label={`${labels[category]} · ${en?'Minutes':'Minuti'} ${index+1}`}><SelectValue/></SelectTrigger><SelectContent>{[0,10,20,30,40,50].map(n=><SelectItem key={n} value={String(n)} disabled={(hours===24&&n!==0)||(hours===0&&n===0)||duplicate(hours*60+n)}>{String(n).padStart(2,'0')}</SelectItem>)}</SelectContent></Select></div></div>}
      </fieldset>;
    })}</div>
    </>}
  </section>;
}
