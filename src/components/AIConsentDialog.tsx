import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { setAIConsent } from '@/lib/aiConsent';
import { useLanguage } from '@/hooks/useLanguage';

/** Open only on an explicit AI request; never block landing or sign-in. */
const AIConsentDialog = () => {
  const [open, setOpen] = useState(false);
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  useEffect(() => {
    const requestOpen = () => setOpen(true);
    window.addEventListener('eterny:ai-consent-request', requestOpen);
    return () => window.removeEventListener('eterny:ai-consent-request', requestOpen);
  }, []);
  const choose = (granted: boolean) => { setAIConsent(granted); setOpen(false); };
  return <Dialog open={open} onOpenChange={(value) => { if (!value) choose(false); }}>
    <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 pr-5"><Sparkles className="h-5 w-5 shrink-0 text-primary" />{it ? 'Intelligenza artificiale e uso dei dati' : 'Artificial intelligence and data use'}</DialogTitle>
        <DialogDescription>{it ? 'Stai interagendo con un gemello digitale AI, non con una persona. Le risposte possono contenere errori.' : 'You are interacting with an AI digital twin, not a person. Responses may contain errors.'}</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 text-sm leading-relaxed text-foreground">
        <p>{it ? 'Per generare risposte, le funzioni AI cloud inviano messaggi, domande, trascrizioni e il contesto personale della funzione ai fornitori AI. In Chat con il Gemello il contesto può comprendere profilo, pensieri, ricordi e promemoria dell’account.' : 'To generate responses, cloud AI features send messages, questions, transcripts and the feature’s personal context to AI providers. In digital twin chat this context may include profile details, thoughts, memories and account reminders.'}</p>
        <p>{it ? 'Le richieste passano tramite Lovable al fornitore del modello selezionato, tra cui Google Gemini, MiniMax e OpenAI. Per la sintesi vocale il testo può essere inviato a Google Cloud Text-to-Speech o ElevenLabs; le prove Telfy riservate possono usare Modal (anche con campione vocale privato) o Fish Audio. Non tutti questi servizi sono utilizzati da ogni account.' : 'Requests pass through Lovable to the selected model provider, including Google Gemini, MiniMax and OpenAI. Speech text may be sent to Google Cloud Text-to-Speech or ElevenLabs; restricted Telfy trials may use Modal (also with a private voice sample) or Fish Audio. Not all accounts use all of these services.'}</p>
        <p>{it ? 'L’audio è sintetico, anche con voce clonata. La clonazione della tua voce richiede un’autorizzazione separata: questo consenso non autorizza l’invio di campioni vocali. Non inserire dati sanitari o medici; i documenti riservati cifrati non vengono inviati al modello.' : 'Audio is synthetic, including cloned voices. Cloning your voice requires separate authorization: this consent does not authorize sending voice samples. Do not enter health or medical data; encrypted confidential documents are not sent to the model.'}</p>
        <p>{it ? 'Verifica le informazioni importanti: i risultati non sostituiscono pareri professionali. Questa informazione di trasparenza fa riferimento all’articolo 50 del Regolamento (UE) 2024/1689 (AI Act).' : 'Verify important information: results do not replace professional advice. This transparency notice refers to Article 50 of Regulation (EU) 2024/1689 (AI Act).'}</p>
        <p className="text-xs text-muted-foreground">{it ? 'Puoi revocare il consenso dalle Impostazioni. Rifiutando, le funzioni AI cloud che lo richiedono restano disattivate; le altre funzioni rimangono disponibili. Trattamento e conservazione dei fornitori sono descritti nella ' : 'You can withdraw consent in Settings. If you decline, cloud AI features requiring consent remain disabled; other features remain available. Provider processing and retention are described in the '}<a href="/privacy-eula#privacy" className="text-primary underline">{it ? 'Informativa sulla Privacy' : 'Privacy Policy'}</a>.</p>
      </div>
      <DialogFooter className="flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={() => choose(false)} className="w-full sm:w-auto">{it ? 'Rifiuta' : 'Decline'}</Button>
        <Button onClick={() => choose(true)} className="w-full sm:w-auto"><ShieldCheck className="mr-1 h-4 w-4" />{it ? 'Autorizzo e continuo' : 'Authorize and continue'}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
};
export default AIConsentDialog;
