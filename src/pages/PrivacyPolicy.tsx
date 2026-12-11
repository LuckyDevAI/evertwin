import AppFooter from "@/components/AppFooter";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";
import ServicePrivacyDetails from '@/components/legal/ServicePrivacyDetails';
import AITransparencyTerms from '@/components/legal/AITransparencyTerms';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <a href="/home" className="text-primary hover:underline text-sm mb-8 inline-block">← Torna alla Home</a>

        <h1 className="text-3xl font-bold mb-2">Informativa sulla Privacy (GDPR)</h1>
        <p className="text-muted-foreground mb-10 text-sm">Ultimo aggiornamento: 11 dicembre 2026</p>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">1. Titolare del Trattamento</h2>
          <p className="text-muted-foreground leading-relaxed">
            Il Titolare del trattamento dei dati personali è <strong>E.T. – Eterny Twin</strong>, con sede operativa in Italia, contattabile tramite il <a href="/contact" className="text-primary hover:underline">modulo di contatto</a>.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">2. Categorie di Dati Personali</h2>
          <p className="text-muted-foreground leading-relaxed">Il Titolare raccoglie e tratta le seguenti categorie di dati:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li><strong>Dati identificativi:</strong> durante la registrazione vengono richiesti esclusivamente indirizzo email e password. Nome, cognome, data di nascita e altri dati possono essere aggiunti volontariamente dal profilo dopo l'accesso. Il numero di telefono non viene mai richiesto né raccolto.</li>
            <li><strong>Contenuti generati dall'utente:</strong> memorie testuali, fotografie, video, registrazioni audio, storie personali</li>
            <li><strong>Campioni vocali personali:</strong> forniti con autorizzazione esplicita per la clonazione; l’articolo 9 GDPR si applica quando il trattamento serve a identificare univocamente una persona.</li>
            <li><strong>Documenti e note personali riservate (facoltativi):</strong> caricati dall'utente in uno spazio protetto e cifrati sul dispositivo con AES-256-GCM tramite una chiave derivata dalla passphrase dell'utente (PBKDF2-SHA256, 100.000 iterazioni). Poiché la chiave non è nota al Titolare, questi contenuti non sono leggibili dai nostri server. Non caricare dati sanitari o medici. Le precedenti schermate sanitarie sono disattivate senza cancellare i dati già presenti.</li>
            <li><strong>Dati tecnici:</strong> indirizzo IP, tipo e versione del browser, sistema operativo, dati di navigazione, log di accesso</li>
            <li><strong>Dati relativi all'eredità digitale:</strong> informazioni sugli eredi designati (nome, email, relazione)</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">3. Finalità e Basi Giuridiche</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-muted-foreground border border-border rounded-lg">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-3 font-medium">Finalità</th>
                  <th className="text-left p-3 font-medium">Base Giuridica</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="p-3">Erogazione del Servizio, gestione account</td>
                  <td className="p-3">Esecuzione del contratto (Art. 6.1.b)</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="p-3">Clonazione vocale, documenti riservati cifrati</td>
                  <td className="p-3">Consenso esplicito (Art. 6.1.a / Art. 9.2.a)</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="p-3">Sicurezza, prevenzione frodi, analytics interni</td>
                  <td className="p-3">Interesse legittimo (Art. 6.1.f)</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="p-3">Comunicazioni di marketing diretto</td>
                  <td className="p-3">Consenso (Art. 6.1.a)</td>
                </tr>
                <tr>
                  <td className="p-3">Adempimenti fiscali e normativi</td>
                  <td className="p-3">Obbligo legale (Art. 6.1.c)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">4. Modalità di Trattamento</h2>
          <p className="text-muted-foreground leading-relaxed">
            I dati personali sono trattati con strumenti automatizzati e manuali, nel rispetto dei principi di liceità, correttezza, trasparenza, limitazione delle finalità, minimizzazione dei dati, esattezza, limitazione della conservazione, integrità e riservatezza (Art. 5 GDPR).
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">5. Periodo di Conservazione</h2>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li><strong>Dati dell'account:</strong> per tutta la durata del rapporto contrattuale e per 5 anni successivi alla cancellazione (obblighi legali)</li>
            <li><strong>Contenuti utente:</strong> fino alla cancellazione dell'account o alla scadenza del piano di abbonamento</li>
            <li><strong>Documenti riservati cifrati:</strong> eliminati entro 30 giorni dalla richiesta di cancellazione</li>
            <li><strong>Campioni vocali:</strong> conservati fino alla revoca del consenso o cancellazione dell'account</li>
            <li><strong>Log tecnici:</strong> conservati per un massimo di 12 mesi</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">6. Destinatari dei Dati e Fornitori AI di Terze Parti</h2>
          <p className="text-muted-foreground leading-relaxed">I dati possono essere comunicati a:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li><strong>Fornitori di servizi cloud:</strong> per hosting e infrastruttura (Lovable Cloud)</li>
            <li><strong>Lovable AI Gateway:</strong> inoltra le richieste al modello selezionato, tra cui Google Gemini, MiniMax e OpenAI.</li>
            <li><strong>Servizi vocali:</strong> Google Cloud Text-to-Speech, ElevenLabs e prove riservate Modal/Fish Audio, secondo la configurazione dell’account.</li>
            <li><strong>OneSignal:</strong> identificativi di account e dispositivo, token e dati per recapitare le notifiche richieste.</li>
            <li><strong>Autorità competenti:</strong> quando richiesto dalla legge.</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">
            <strong>Quali dati vengono inviati ai fornitori AI:</strong> esclusivamente i
            messaggi di testo, le domande, i prompt e le trascrizioni vocali che
            l'utente sceglie volontariamente di sottoporre a una funzione AI
            (Chat con il Gemello, F.A.Q. intelligente, Agenda AI, Avvocato AI,
            Tips, Dieta Smart, Traduttore, gemello digitale vocale), oltre al contesto personale della funzione.
            Nella chat questo può includere profilo, ricordi e promemoria. I documenti riservati cifrati non sono inviati al modello;
            i campioni vocali sono inviati a ElevenLabs per la clonazione autorizzata o resi disponibili temporaneamente a Modal nelle prove Telfy abilitate. La tabella condivisa descrive anche Google Cloud Text-to-Speech, Fish Audio e OneSignal.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            <strong>Finalità:</strong> generare la risposta richiesta dall'utente.
            Il trattamento dei fornitori segue le rispettive condizioni e garanzie contrattuali applicabili;
            non garantiamo assenza di addestramento o cancellazione immediata senza una verifica contrattuale.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            <strong>Consenso:</strong> prima del primo invio di dati a un fornitore
            AI di terze parti, l'app richiede un consenso esplicito tramite
            apposita finestra di dialogo. Il consenso può essere revocato in
            qualsiasi momento dalle impostazioni dell'app; in tal caso le
            funzioni AI saranno disattivate.
          </p>
          <p className="text-muted-foreground leading-relaxed font-medium">
            🔒 NON vendiamo, cediamo o condividiamo i dati personali con terze parti per finalità di marketing.
          </p>
        </section>


        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">7. Trasferimento verso Paesi Terzi</h2>
          <p className="text-muted-foreground leading-relaxed">
            L’archivio dell’account usa Lovable Cloud; AI, voce e notifiche possono coinvolgere fornitori che elaborano dati anche fuori dall’Unione Europea. Le sedi effettive, le garanzie per i trasferimenti e i tempi di conservazione devono essere verificati nelle condizioni applicabili ai servizi utilizzati: non dichiariamo una permanenza esclusiva nell’UE o clausole contrattuali già verificate per tutti i fornitori.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">8. Diritti dell'Interessato</h2>
          <p className="text-muted-foreground leading-relaxed">Ai sensi degli Artt. 15-22 del GDPR, l'interessato ha diritto a:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li><strong>Accesso</strong> – ottenere conferma e copia dei dati trattati (Art. 15)</li>
            <li><strong>Rettifica</strong> – correggere dati inesatti o incompleti (Art. 16)</li>
            <li><strong>Cancellazione</strong> – richiedere la cancellazione dei dati ("diritto all'oblio", Art. 17)</li>
            <li><strong>Limitazione</strong> – limitare il trattamento in determinati casi (Art. 18)</li>
            <li><strong>Portabilità</strong> – ricevere i dati in formato strutturato e leggibile (Art. 20)</li>
            <li><strong>Opposizione</strong> – opporsi al trattamento basato su interesse legittimo (Art. 21)</li>
            <li><strong>Revoca del consenso</strong> – revocare il consenso in qualsiasi momento senza pregiudizio (Art. 7.3)</li>
            <li><strong>Processo decisionale automatizzato</strong> – non essere soggetto a decisioni basate esclusivamente su trattamento automatizzato (Art. 22)</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">
            Per esercitare i propri diritti: <a href="/contact" className="text-primary hover:underline">modulo di contatto</a>. Risposta entro 30 giorni.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">9. Misure di Sicurezza</h2>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Cifratura in transito (HTTPS/TLS) per tutte le comunicazioni</li>
            <li>Cifratura a riposo AES-256-GCM, con chiave derivata dalla passphrase dell'utente, per backup <code>.gdtwin</code> e documenti riservati: non leggibili dai nostri server</li>
            <li>Gli altri contenuti (memorie, chat, foto) sono cifrati a riposo dal provider di archiviazione ma restano tecnicamente leggibili dal server: per correttezza non li definiamo "end-to-end"</li>
            <li>Accesso con WebAuthn/passkey sui dispositivi compatibili; non è una garanzia universale di autenticazione multifattore</li>
            <li>Monitoraggio continuo degli accessi e audit log</li>
            <li>Separazione dei dati per utente con Row Level Security</li>
            <li>File privati accessibili solo tramite URL firmati con scadenza 1 ora</li>
            <li>Intestazioni di sicurezza HTTP: CSP, HSTS, frame-ancestors, nosniff, Referrer-Policy, Permissions-Policy</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">10. Autorità di Controllo</h2>
          <p className="text-muted-foreground leading-relaxed">
            L'interessato ha il diritto di proporre reclamo all'autorità di controllo competente: <strong>Garante per la Protezione dei Dati Personali</strong>, Piazza Venezia 11, 00187 Roma – <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">www.garanteprivacy.it</a>.
          </p>
        </section>

        <section className="mb-8 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">11. Modifiche alla Privacy Policy</h2>
          <p className="text-muted-foreground leading-relaxed">
            Il Titolare si riserva il diritto di aggiornare la presente Informativa. Le modifiche sostanziali saranno comunicate via email e/o notifica in-app con almeno 15 giorni di preavviso. La versione aggiornata sarà sempre disponibile a questa pagina.
          </p>
        </section>

        <section className="mb-10 space-y-4"><AITransparencyTerms /><ServicePrivacyDetails /></section>
        <LegalAcceptanceButtons documentKey="privacy-policy" documentLabel="Privacy Policy (GDPR)" />

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          © 2026 E.T. (Eterny Twin) — Tutti i diritti riservati
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default PrivacyPolicy;
