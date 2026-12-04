import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Phone, PhoneOff, Volume2, VolumeX, RotateCcw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { speakWithTwinVoice, stopDeviceVoice, type TwinSpeakResult } from '@/lib/twinVoice';
import { telfyAction, type TelfyCall, type TelfySettings } from '@/lib/telfy';
import { useLanguage } from '@/hooks/useLanguage';
import telfyIcon from '@/assets/icons3d/telfy.png';
import { toast } from 'sonner';
import { vibrateTelfy } from '@/lib/telfyNative';
import { startTelfyRinging } from '@/lib/telfyRinging';
import { telfySpeechChunks } from '@/lib/telfySpeech';
import { telfyLeadLabel } from '../../../supabase/functions/_shared/telfy-alerts';
import AITransparencyNotice from '@/components/AITransparencyNotice';

export default function TelfyCallScreen({ call, settings, onClose }: {call:TelfyCall; settings:TelfySettings|null; onClose:()=>void}) {
  const {currentLanguage}=useLanguage(); const en=currentLanguage.startsWith('en');
  const [active,setActive]=useState(call.status==='answered'); const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(call.message??''); const [seconds,setSeconds]=useState(0);
  const [voice,setVoice]=useState(''); const [reading,setReading]=useState(false); const [muted,setMuted]=useState(false);
  const speech=useRef<TwinSpeakResult|null>(null); const mounted=useRef(true); const generation=useRef(0);
  const ringContext=useRef<AudioContext|null>(null); const closeRef=useRef(onClose); closeRef.current=onClose;
  const stopSpeech=()=>{ generation.current++; speech.current?.audio?.pause(); if(speech.current?.objectUrl) URL.revokeObjectURL(speech.current.objectUrl); speech.current=null; stopDeviceVoice(); };
  const stopRing=()=>{ void ringContext.current?.close().catch(()=>{}); ringContext.current=null; navigator.vibrate?.(0); };
  useEffect(()=>{
    mounted.current=true; const previous=document.body.style.overflow; document.body.style.overflow='hidden';
    return ()=>{mounted.current=false; stopSpeech(); stopRing(); document.body.style.overflow=previous;};
  },[]);
  useEffect(()=>{
    if(active||busy) return;
    const ring=()=>{
      if(settings?.vibration_enabled!==false) vibrateTelfy();
      if(settings?.sound_enabled===false) return;
      try {
        const ctx=ringContext.current??new AudioContext(); ringContext.current=ctx;
        void ctx.resume().catch(()=>{});
        for(const frequency of [440,480]) {
          const oscillator=ctx.createOscillator(); const gain=ctx.createGain(); oscillator.frequency.value=frequency;
          gain.gain.setValueAtTime(0,ctx.currentTime); gain.gain.linearRampToValueAtTime(.09,ctx.currentTime+.04); gain.gain.setValueAtTime(.09,ctx.currentTime+.9); gain.gain.linearRampToValueAtTime(0,ctx.currentTime+1);
          oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime+1.1);
        }
      } catch { /* iOS may require a touch before allowing audio. */ }
    };
    const stop=startTelfyRinging(ring,()=>{
      stopRing();
      void telfyAction('miss',call.id).catch(()=>{}).finally(()=>{if(mounted.current)closeRef.current();});
    },call.lead_minutes>0);
    return ()=>{stop();stopRing();};
  },[active,busy,call.id,call.lead_minutes,settings?.sound_enabled,settings?.vibration_enabled]);
  useEffect(()=>{if(!active) return; const timer=window.setInterval(()=>setSeconds(n=>n+1),1000);return ()=>window.clearInterval(timer);},[active]);
  async function read(text:string) {
    stopSpeech(); const ownGeneration=generation.current; setReading(true);
    const chunks=telfySpeechChunks(text);
    const play=async(index:number):Promise<void>=>{
      const chunk=chunks[index];
      if(!chunk || !mounted.current || generation.current!==ownGeneration){if(mounted.current&&generation.current===ownGeneration)setReading(false);return;}
      const result=await speakWithTwinVoice(chunk,{context:'telfy',onEnded:()=>{if(mounted.current&&generation.current===ownGeneration)void play(index+1);},onError:()=>{if(mounted.current&&generation.current===ownGeneration){setReading(false);setVoice(en?'Audio unavailable':'Audio non disponibile');}}});
      if(!mounted.current || generation.current!==ownGeneration){result.audio?.pause();if(result.objectUrl)URL.revokeObjectURL(result.objectUrl);stopDeviceVoice();return;}
      speech.current=result; setVoice(result.provider==='modal'?(result.usedClonedVoice?(en?'Your cloned voice · Modal':'La tua voce clonata · Modal'):(en?'Digital twin voice · Modal':'Voce del gemello · Modal')):result.usedClonedVoice?(en?'Your cloned voice':'La tua voce clonata'):result.usedDeviceVoice?(en?'Device voice':'Voce del dispositivo'):(en?'Digital twin voice':'Voce del gemello'));
    };
    await play(0);
  }
  async function answer() {
    setBusy(true); stopRing();
    try {const answered=await telfyAction('answer',call.id);if(!mounted.current)return;setMessage(answered.message??'');setActive(true);void read(answered.message??'');}
    catch{
      // The call was already handled, snoozed for later or cancelled elsewhere: close instead of leaving a dead screen.
      toast.info(en?'This call is no longer available. I’ll call you back when it’s due.':'Questa chiamata non è più disponibile. Ti richiamo all’orario previsto.');
      if(mounted.current)onClose();
    }finally{if(mounted.current)setBusy(false);}
  }
  async function close(action:'snooze'|'complete') {
    setBusy(true);stopSpeech();stopRing();
    try {await telfyAction(action,call.id);if(action==='snooze')toast.success(en?'I’ll call back in 20 minutes':'Ti richiamo tra 20 minuti');onClose();}
    catch(error){
      // The server already treats already-handled calls as success, so a failure here is real
      // (no session, network error, server error): warn and keep the screen open so the user can retry.
      toast.error(error instanceof Error&&error.message?error.message:(en?'Action failed, please retry':'Azione non riuscita, riprova'));
      if(mounted.current)setBusy(false);
    }
  }
  const screen=(
    <div className="telfy-call-screen" role="dialog" aria-modal="true" aria-label={en?'Telfy virtual call':'Chiamata virtuale Telfy'}>
      <div className="mx-auto flex min-h-full w-full max-w-lg flex-col items-center gap-6 px-6 py-8 text-center">
        <p className="text-sm font-semibold text-muted-foreground">TELFY · {en?'VIRTUAL CALL':'CHIAMATA VIRTUALE'}</p>
        <AITransparencyNotice audio />
        <img src={telfyIcon} width={160} height={160} alt="" className="h-32 w-32 object-contain sm:h-40 sm:w-40" />
        <div><h2 className="font-display text-4xl font-bold">{en?'My Twin':'Mio Gemello'}</h2><p className="mt-2 text-muted-foreground">{active?`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`:(en?'Incoming call…':'Chiamata in arrivo…')}</p>{call.lead_minutes>0&&<p className="mt-2 text-sm font-semibold">{en?'Prealert':'Preavviso'} · {telfyLeadLabel(call.lead_minutes,en)}</p>}</div>
        {active?<>
          <div className="w-full flex-1 space-y-5 py-4"><p className="whitespace-pre-wrap break-words text-xl leading-relaxed text-foreground" aria-live="polite">{message}</p><p className="text-sm text-muted-foreground">{voice}</p></div>
          <div className="flex gap-5"><Button variant="outline" size="icon" className="h-14 w-14 rounded-full" aria-label={muted?(en?'Enable sound':'Attiva audio'):(en?'Mute':'Disattiva audio')} onClick={()=>{if(!muted){stopSpeech();setReading(false);}else void read(message);setMuted(!muted);}}>{muted?<VolumeX/>:<Volume2/>}</Button><Button variant="outline" size="icon" className="h-14 w-14 rounded-full" aria-label={en?'Listen again':'Riascolta'} disabled={busy||reading} onClick={()=>{setMuted(false);void read(message);}}><RotateCcw/></Button></div>
          <Button className="telfy-decline h-16 w-16 rounded-full" aria-label={en?'End call':'Chiudi chiamata'} disabled={busy} onClick={()=>void close('complete')}><PhoneOff className="!h-7 !w-7"/></Button>
        </>:<>
          <div className="min-h-16 flex-1"/>
          <div className="grid w-full grid-cols-2 gap-6 pb-6">
            <div className="flex flex-col items-center gap-3"><Button className="telfy-decline h-16 w-16 rounded-full" aria-label={en?'Call back in 20 minutes':'Richiamami tra 20 minuti'} disabled={busy} onClick={()=>void close('snooze')}><PhoneOff className="!h-7 !w-7"/></Button><span className="text-sm font-medium">{en?'Call back in':'Richiamami tra'}<br/>20 {en?'minutes':'minuti'}</span></div>
            <div className="flex flex-col items-center gap-3"><Button autoFocus className="telfy-answer h-16 w-16 rounded-full" aria-label={en?'Answer':'Rispondi'} disabled={busy} onClick={()=>void answer()}>{busy?<Loader2 className="animate-spin"/>:<Phone className="!h-7 !w-7"/>}</Button><span className="text-sm font-medium">{en?'Answer':'Rispondi'}</span></div>
          </div>
        </>}
      </div>
    </div>
  );
  return createPortal(screen,document.body);
}