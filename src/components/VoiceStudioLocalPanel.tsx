import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Volume2, ExternalLink } from 'lucide-react';
import { getNativeShell, getCapacitorPlatform } from '@/lib/nativePlatform';
import { detectPlatform, fetchRelease, isLocalRunning, pickAssets, synthesizeLocal, type VSPlatform, type VSRelease } from '@/lib/voiceStudio';

const labels: Record<VSPlatform, string> = { windows: 'Windows', mac: 'Mac', linux: 'Linux', android: 'Android', ios: 'iPhone' };

export default function VoiceStudioLocalPanel({ text }: { text: string }) {
  const [rel, setRel] = useState<VSRelease | null>(null);
  const [running, setRunning] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [url, setUrl] = useState('');
  const isIosNative = getNativeShell() !== 'web' && (getCapacitorPlatform() === 'ios' || /iPhone|iPad/.test(navigator.userAgent));
  const platform = detectPlatform(navigator.userAgent);

  useEffect(() => { void fetchRelease().then(setRel); void isLocalRunning().then(setRunning); }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  async function speak() {
    setBusy(true); setErr('');
    try { const b = await synthesizeLocal(text); setUrl(URL.createObjectURL(b)); }
    catch { setErr('VoiceStudio non è aperto su questo dispositivo.'); }
    finally { setBusy(false); }
  }

  const files = rel ? pickAssets(rel.assets, platform) : [];
  return (
    <section className="space-y-3 border-t border-border pt-4" aria-label="VoiceStudio locale">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold">VoiceStudio · clonazione in 5 secondi</h4>
        <span role="status" className="text-xs text-muted-foreground">
          {running === null ? 'Verifica…' : running ? 'Attivo su questo dispositivo' : 'Non attivo'}
        </span>
      </div>
      <Button onClick={speak} disabled={busy || !text.trim() || !running} className="w-full">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />} Leggi con VoiceStudio
      </Button>
      {err && <p className="text-xs text-destructive">{err}</p>}
      {url && <audio controls src={url} className="w-full" />}
      {!isIosNative && rel && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Scarica {rel.tag_name} per {labels[platform]}:</p>
          {files.map(f => (
            <Button key={f.name} asChild variant="outline" className="w-full justify-between">
              <a href={f.browser_download_url} target="_blank" rel="noopener noreferrer">
                <span className="flex items-center gap-2 truncate"><Download className="h-4 w-4" />{f.name}</span>
                <span className="text-xs">{(f.size / 1e6).toFixed(0)} MB</span>
              </a>
            </Button>
          ))}
          <a href={rel.html_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary underline">
            Tutte le versioni e novità <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </section>
  );
}
