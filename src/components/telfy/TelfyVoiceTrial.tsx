import { useEffect, useRef, useState } from 'react';
import { Headphones, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { generateOpenRouterVoice, openRouterVoiceEnabled, setOpenRouterVoiceEnabled } from '@/lib/openRouterVoice';

export default function TelfyVoiceTrial({ userId, en }: { userId: string; en: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const audio = useRef<HTMLAudioElement>(null);
  const generation = useRef(0);
  useEffect(() => {
    let alive = true;
    void openRouterVoiceEnabled(userId).then(value => { if (alive) { setEnabled(value); setLoaded(true); } });
    return () => { alive = false; generation.current++; };
  }, [userId]);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  async function listen() {
    const own = ++generation.current;
    setBusy(true); setReady(false); setError('');
    try {
      const blob = await generateOpenRouterVoice(en ? 'Hello! I am your digital twin. This is a voice test for your reminders and welcome greeting. Your reminder is ready.' : 'Ciao! Sono il tuo gemello digitale. Questa è una prova della voce per promemoria e saluto di benvenuto. Il tuo promemoria è pronto.', 'trial');
      if (generation.current !== own) return;
      setAudioUrl(URL.createObjectURL(blob)); setReady(true);
    } catch (e) { if (generation.current === own) setError(e instanceof Error ? e.message : 'Audio non disponibile'); }
    finally { if (generation.current === own) setBusy(false); }
  }
  async function change(value: boolean) {
    setBusy(true); setError('');
    try { await setOpenRouterVoiceEnabled(userId, value); setEnabled(value); }
    catch (e) { setError(e instanceof Error ? e.message : 'Impostazione non salvata'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-4 border-t border-border pt-5" aria-label={en ? 'OpenRouter voice trial' : 'Prova voce OpenRouter'}>
    <h3 className="font-display text-xl font-bold">{en ? 'OpenRouter voice · trial' : 'Voce OpenRouter · prova'}</h3>
    <p className="text-sm text-muted-foreground">Fish Audio · {en ? 'Free' : 'Gratuita'} · {en ? 'Standard voice, not your clone' : 'Voce standard, non la tua clonata'}</p>
    <Button variant="outline" className="h-12 w-full" disabled={busy || !loaded} onClick={() => void listen()}>
      {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Headphones className="mr-2 h-4 w-4"/>}{en ? 'Generate listening sample' : 'Genera prova d’ascolto'}
    </Button>
    {audioUrl && <div className="space-y-2"><audio ref={audio} src={audioUrl} controls className="w-full" aria-label={en ? 'OpenRouter audio sample' : 'Campione audio OpenRouter'}/><Button variant="ghost" className="h-12" onClick={() => { if (audio.current) { audio.current.currentTime = 0; void audio.current.play().catch(() => setError(en ? 'Press play on the audio player' : 'Premi play nel lettore audio')); } }}><RotateCcw className="mr-2 h-4 w-4"/>{en ? 'Listen again' : 'Riascolta'}</Button></div>}
    <div className="flex items-center justify-between gap-4"><Label htmlFor="telfy-openrouter">{en ? 'Use for reminders and welcome greeting' : 'Usa per promemoria e saluto di benvenuto'}</Label><Switch id="telfy-openrouter" checked={enabled} disabled={busy || !loaded || (!ready && !enabled)} onCheckedChange={value => void change(value)}/></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}