import { useLanguage } from '@/hooks/useLanguage';

/** Shared disclosure: describe configured paths, never promise provider retention or residency. */
export default function ProviderPrivacyTable() {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  const rows = it ? [
    ['Lovable Cloud', 'Account, contenuti, file e log del servizio.', 'Accesso, archiviazione e sincronizzazione. I contenuti ordinari possono essere letti dal server per erogare il servizio.'],
    ['Lovable AI Gateway · Google Gemini, MiniMax, OpenAI', 'Richiesta, trascrizioni e contesto usato dalla funzione; nella chat anche profilo, ricordi e promemoria.', 'Risposte AI cloud dopo il consenso previsto dalla funzione. Il fornitore dipende dal modello selezionato.'],
    ['Supermemory · TeraMemory', 'Testi, link pubblici e note memorizzate inviati volontariamente; metadati di origine.', 'Chiave personale cifrata custodita in Lovable Cloud. Nessuna chiave condivisa né password social. Copia ricercabile esterna, non backup completo; i dati restano nell’account Supermemory dopo lo scollegamento. Costi e conservazione dipendono da Supermemory, con archiviazione negli Stati Uniti per impostazione predefinita.'],
    ['OneSignal', 'Identificativi di account e dispositivo, token e dati della notifica.', 'Recapito delle notifiche autorizzate. Gli avvisi Telfy non includono il testo del promemoria nel messaggio push.'],
    ['OpenStreetMap · mappe dei Luoghi del cuore', 'Indirizzo IP e richieste delle immagini della mappa, che indicano l’area visualizzata.', 'Caricamento delle mappe da tile.openstreetmap.org quando apri la mappa. Titoli e note restano nell’account e non vengono inviati al servizio cartografico. Disponibilità soggetta ai limiti del servizio.'],
    ['Google Cloud Text-to-Speech', 'Testo da leggere e lingua della voce.', 'Sintesi vocale Telfy quando configurata; non richiede la password Google dell’utente.'],
    ['ElevenLabs', 'Testo da leggere; campioni vocali per la clonazione autorizzata.', 'Sintesi e voce personale quando abilitate. L’autorizzazione alla clonazione è distinta dal consenso AI.'],
    ['Modal · prova vocale Telfy', 'Testo da leggere e accesso temporaneo al campione vocale dell’account.', 'Prova limitata agli account abilitati. Il campione è reso disponibile con un collegamento privato a scadenza breve.'],
    ['Fish Audio · prova vocale Telfy', 'Testo da leggere e identificativo della voce già creata sul servizio.', 'Percorso sperimentale riservato agli account amministratori, quando configurato; non è il servizio di tutti gli utenti.'],
    ['Dispositivo / sistema operativo', 'Audio per dettatura e testo per la voce di sistema.', 'Le funzioni locali possono lavorare sul dispositivo; i servizi vocali del browser o del sistema possono usare il proprio fornitore cloud.'],
  ] : [
    ['Lovable Cloud', 'Accounts, content, files and service logs.', 'Sign-in, storage and synchronization. Ordinary content can be read by the server to provide the service.'],
    ['Lovable AI Gateway · Google Gemini, MiniMax, OpenAI', 'Requests, transcripts and feature context; chat may also include profile details, memories and reminders.', 'Cloud AI responses after the consent required by the feature. The provider depends on the selected model.'],
    ['Supermemory · TeraMemory', 'Voluntarily submitted text, public links and saved thoughts; source metadata.', 'Personal key stored encrypted in Lovable Cloud. No shared key or social passwords. External searchable copy, not a full backup; copies stay in the Supermemory account after disconnection. Costs and retention depend on Supermemory, with US storage by default.'],
    ['OneSignal', 'Account and device identifiers, tokens and notification data.', 'Delivery of authorized notifications. Telfy push messages do not contain reminder text.'],
    ['OpenStreetMap · Favorite places maps', 'IP address and map-image requests, indicating the displayed area.', 'Loads maps from tile.openstreetmap.org when you open the map. Titles and notes remain in your account and are not sent to the map service. Availability is subject to service limits.'],
    ['Google Cloud Text-to-Speech', 'Text to read and voice language.', 'Telfy speech when configured; your Google password is not required.'],
    ['ElevenLabs', 'Text to read; voice samples for authorized cloning.', 'Speech and personal voice when enabled. Voice cloning authorization is separate from AI consent.'],
    ['Modal · Telfy voice trial', 'Text to read and temporary access to the account’s voice sample.', 'Trial limited to enabled accounts. The sample is provided through a short-lived private link.'],
    ['Fish Audio · Telfy voice trial', 'Text to read and the identifier of a voice already created on the service.', 'Experimental path for administrator accounts when configured; not the service used by all users.'],
    ['Device / operating system', 'Audio for dictation and text for system speech.', 'Local features may run on the device; browser or operating-system speech services may use their own cloud provider.'],
  ];
  return <section className="space-y-3" aria-label={it ? 'Trasparenza fornitori' : 'Provider transparency'}>
    <h3 className="text-lg font-medium text-foreground">{it ? 'Trasparenza fornitori: quali dati e perché' : 'Provider transparency: what data and why'}</h3>
    <p className="text-sm text-muted-foreground">{it ? 'Sono descritti i percorsi disponibili: non tutti i fornitori ricevono ogni richiesta. Conservazione, luoghi di trattamento e garanzie contrattuali dipendono dal servizio e dalla configurazione; non garantiamo che tutti i dati restino nell’UE, né cancellazione immediata o esclusione dall’addestramento presso terzi senza verifica delle condizioni applicabili.' : 'These are the available paths: not every provider receives every request. Retention, processing locations and contractual safeguards depend on the service and configuration. We do not guarantee EU-only processing, immediate third-party deletion or exclusion from training without verification of the applicable terms.'}</p>
    <table className="w-full table-fixed border border-border text-left text-sm text-muted-foreground">
      <caption className="sr-only">{it ? 'Fornitori, dati trattati e finalità' : 'Providers, data processed and purposes'}</caption>
      <thead className="bg-muted/50"><tr>{(it ? ['Fornitore', 'Dati', 'Finalità e condizioni'] : ['Provider', 'Data', 'Purpose and conditions']).map(label => <th key={label} scope="col" className="p-2 sm:p-3 break-words font-medium text-foreground">{label}</th>)}</tr></thead>
      <tbody>{rows.map(([provider, data, purpose]) => <tr key={provider} className="border-t border-border align-top"><th scope="row" className="p-2 sm:p-3 break-words font-medium">{provider}</th><td className="p-2 sm:p-3 break-words">{data}</td><td className="p-2 sm:p-3 break-words">{purpose}</td></tr>)}</tbody>
    </table>
  </section>;
}