import { Database, LockKeyhole, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/hooks/useLanguage';

export default function DataTrustSection() {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  const cards = [
    { icon: Database, title: it ? 'Account e archivio' : 'Account and archive', body: it ? 'Lovable Cloud conserva i contenuti sincronizzati nel tuo account. Le funzioni offline mantengono anche copie sul dispositivo. AI e voce possono coinvolgere fornitori esterni: non tutto viene elaborato solo sul telefono o nell’UE.' : 'Lovable Cloud stores synchronized content in your account. Offline features also keep copies on your device. AI and voice may involve external providers: not everything is processed only on your phone or in the EU.' },
    { icon: LockKeyhole, title: it ? 'Protezione, senza equivoci' : 'Protection, clearly explained', body: it ? 'Le comunicazioni cloud usano HTTPS/TLS. Backup .gdtwin e documenti cifrati sul dispositivo hanno una protezione distinta dai normali ricordi, chat e foto: questi ultimi restano leggibili dal server per erogare il servizio, non sono tutti end-to-end.' : 'Cloud communications use HTTPS/TLS. Device-encrypted .gdtwin backups and documents have different protection from ordinary memories, chats and photos: the latter remain readable by the server to provide the service and are not all end-to-end encrypted.' },
    { icon: Download, title: it ? 'Scelte e portabilità' : 'Choices and portability', body: it ? 'Puoi esportare un backup cifrato, gestire i consensi e richiedere la cancellazione dell’account. Conserva il codice del backup separatamente dal file. Le condizioni di conservazione dei fornitori esterni sono descritte nell’informativa.' : 'You can export an encrypted backup, manage consent and request account deletion. Keep the backup code separate from the file. External providers’ retention conditions are described in the privacy notice.' },
  ];
  return <section aria-labelledby="data-trust-title" className="container mx-auto px-4 py-10 sm:px-6">
    <div className="rounded-2xl border border-border bg-card/90 p-5 sm:p-8">
      <h2 id="data-trust-title" className="font-display text-2xl sm:text-3xl font-bold text-center">{it ? 'Dove vivono i tuoi dati?' : 'Where does your data live?'}</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-3">{cards.map(({ icon: Icon, title, body }) => <div key={title} className="min-w-0 space-y-2"><Icon aria-hidden="true" className="h-6 w-6 text-primary" /><h3 className="font-semibold">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{body}</p></div>)}</div>
      <p className="mt-6 text-center"><Link to="/privacy-eula#privacy" className="text-primary underline underline-offset-4">{it ? 'Leggi dati, fornitori e condizioni' : 'Read about data, providers and conditions'}</Link></p>
    </div>
  </section>;
}