import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Volume2 } from 'lucide-react';
import { getPersonalVoiceStatus, preparePersonalVoice, synthesizePersonalVoice, type PersonalVoiceStatus } from '@/lib/personalPiperVoice';

export default function PersonalPiperVoicePanel({ text }: { text: string }) {
  const [status, setStatus] = useState<PersonalVoiceStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const currentUrl = useRef('');
  useEffect(() => {
    let active = true;
    void getPersonalVoiceStatus().then(value => { if (active) setStatus(value); }).catch(() => {});
    return () => { active = false; if (currentUrl.current) URL.revokeObjectURL(currentUrl.current); };
  }, []);

  async function run(read: boolean) {
    setBusy(true); setError('');
    try {
      if (read) {
        const audio = await synthesizePersonalVoice(text);
        if (!audio) throw new Error('Voce personale non disponibile');
        if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
        currentUrl.current = URL.createObjectURL(audio);
        setAudioUrl(currentUrl.current);
      } else {
        await preparePersonalVoice();
      }
      setStatus(await getPersonalVoiceStatus());
    } catch (e) { setError(e instanceof Error ? e.message : 'Voce non disponibile'); }
    finally { setBusy(false); }
  }
  if (!status) return null;
  return (
    <section className="space-y-3 border-t border-border pt-4" aria-label="Voce personale offline">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold">Voce personale · {status.name}</h4>
        <span role="status" className="text-xs text-muted-foreground">{status.saved ? 'Salvata sul dispositivo' : 'Non ancora salvata sul dispositivo'}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {!status.saved && <Button variant="outline" size="sm" onClick={() => void run(false)} disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Salva sul dispositivo ({Math.round(status.size / 1024 / 1024)} MB)
        </Button>}
        <Button size="sm" disabled={busy || !text.trim()} onClick={() => void run(true)}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Volume2 className="mr-2 h-4 w-4" />}
          {busy ? 'Preparazione…' : 'Leggi con la mia voce'}
        </Button>
      </div>
      {audioUrl && <audio controls src={audioUrl} className="w-full" aria-label="Anteprima della mia voce" />}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </section>
  );
}