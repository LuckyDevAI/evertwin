import AppFooter from "@/components/AppFooter";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";

const PrivacyTerms = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <a href="/home" className="text-primary hover:underline text-sm mb-8 inline-block">← Torna alla Home</a>

        <h1 className="text-3xl font-bold mb-2">Privacy, Termini di Servizio e Cookie Policy</h1>
        <p className="text-muted-foreground mb-10 text-sm">Ultimo aggiornamento: 25 febbraio 2026</p>

        {/* ── SEZIONE 1: TERMINI DI SERVIZIO ── */}
        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">1. Termini di Servizio</h2>

          <h3 className="text-lg font-medium mt-6">1.1 Accettazione dei Termini</h3>
          <p className="text-muted-foreground leading-relaxed">
            Accedendo e utilizzando la piattaforma Gemello AGI (di seguito "Servizio"), fornita da E.T. – Eterny Twin (di seguito "Titolare"), l'utente accetta integralmente i presenti Termini di Servizio. Se non si accettano tali condizioni, è necessario interrompere immediatamente l'uso del Servizio.
          </p>

          <h3 className="text-lg font-medium mt-6">1.2 Descrizione del Servizio</h3>
          <p className="text-muted-foreground leading-relaxed">
            Gemello AGI è una piattaforma digitale che consente agli utenti di creare e gestire un gemello digitale personale, archiviare memorie (testo, audio, foto, video), clonare la propria voce tramite intelligenza artificiale, gestire la propria eredità digitale e interagire con un gemello digitale personalizzato.
          </p>

          <h3 className="text-lg font-medium mt-6">1.3 Registrazione e Account</h3>
          <p className="text-muted-foreground leading-relaxed">
            Per utilizzare il Servizio è necessario creare un account fornendo informazioni veritiere e aggiornate. L'utente è responsabile della riservatezza delle proprie credenziali e di tutte le attività svolte tramite il proprio account. È vietato condividere le credenziali con terzi.
          </p>

          <h3 className="text-lg font-medium mt-6">1.4 Contenuti dell'Utente</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'utente mantiene la piena titolarità dei contenuti caricati sulla piattaforma. Concede al Titolare una licenza limitata, non esclusiva e revocabile per l'elaborazione tecnica necessaria all'erogazione del Servizio. Il Titolare non utilizza i contenuti dell'utente per finalità commerciali, pubblicitarie o di profilazione.
          </p>

          <h3 className="text-lg font-medium mt-6">1.5 Condotta dell'Utente</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'utente si impegna a non utilizzare il Servizio per scopi illeciti, non caricare contenuti che violino diritti di terzi, non tentare di accedere in modo non autorizzato ai sistemi del Servizio e non utilizzare il Servizio per attività di spam o phishing.
          </p>

          <h3 className="text-lg font-medium mt-6">1.6 Limitazione di Responsabilità</h3>
          <p className="text-muted-foreground leading-relaxed">
            Il Servizio è fornito "così com'è" senza garanzie di alcun tipo. Il Titolare non sarà responsabile per danni indiretti, incidentali o consequenziali derivanti dall'uso del Servizio, inclusa la perdita di dati.
          </p>

          <h3 className="text-lg font-medium mt-6">1.7 Modifiche ai Termini</h3>
          <p className="text-muted-foreground leading-relaxed">
            Il Titolare si riserva il diritto di modificare i presenti Termini in qualsiasi momento. Le modifiche saranno comunicate tramite email o notifica in-app. L'uso continuato del Servizio dopo la notifica costituisce accettazione delle modifiche.
          </p>

          <h3 className="text-lg font-medium mt-6">1.8 Risoluzione</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'utente può cancellare il proprio account in qualsiasi momento dalle impostazioni del profilo. Il Titolare può sospendere o terminare l'accesso in caso di violazione dei presenti Termini, previo avviso quando possibile.
          </p>
        </section>

        {/* ── SEZIONE 2: PRIVACY POLICY (GDPR) ── */}
        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">2. Informativa sulla Privacy (GDPR)</h2>
          <p className="text-muted-foreground leading-relaxed">
            Ai sensi del Regolamento (UE) 2016/679 (GDPR) e del D.Lgs. 196/2003 come modificato dal D.Lgs. 101/2018.
          </p>

          <h3 className="text-lg font-medium mt-6">2.1 Titolare del Trattamento</h3>
          <p className="text-muted-foreground leading-relaxed">
            Il Titolare del trattamento dei dati personali è E.T. – Eterny Twin, contattabile all'indirizzo email: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a>.
          </p>

          <h3 className="text-lg font-medium mt-6">2.2 Dati Raccolti</h3>
          <p className="text-muted-foreground leading-relaxed">Raccogliamo le seguenti categorie di dati:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li><strong>Dati di registrazione:</strong> email e password; nome, cognome e data di nascita sono facoltativi e aggiunti dal profilo. Il numero di telefono non viene richiesto.</li>
            <li><strong>Contenuti utente:</strong> memorie, storie, registrazioni vocali, foto, video</li>
            <li><strong>Documenti riservati (facoltativi):</strong> cifrati sul dispositivo con AES-256-GCM e chiave derivata dalla passphrase dell'utente, quindi non leggibili dai nostri server. Non richiediamo dati sanitari o medici.</li>
            <li><strong>Dati tecnici:</strong> indirizzo IP, tipo di browser, sistema operativo, dati di navigazione</li>
            <li><strong>Dati biometrici vocali:</strong> campioni vocali per la clonazione AI (previo consenso esplicito)</li>
          </ul>

          <h3 className="text-lg font-medium mt-6">2.3 Finalità e Base Giuridica</h3>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li><strong>Esecuzione del contratto (Art. 6.1.b):</strong> erogazione del Servizio, gestione account, assistenza</li>
            <li><strong>Consenso esplicito (Art. 6.1.a):</strong> clonazione vocale, documenti riservati cifrati, invio di contenuti ai fornitori AI, marketing diretto</li>
            <li><strong>Interesse legittimo (Art. 6.1.f):</strong> sicurezza, prevenzione frodi, miglioramento del Servizio</li>
            <li><strong>Obbligo legale (Art. 6.1.c):</strong> adempimenti fiscali e normativi</li>
          </ul>

          <h3 className="text-lg font-medium mt-6">2.4 Conservazione dei Dati</h3>
          <p className="text-muted-foreground leading-relaxed">
            I dati personali sono conservati per la durata necessaria alle finalità per cui sono stati raccolti. I contenuti dell'utente (memorie, gemello digitale) sono conservati fino alla cancellazione dell'account o alla scadenza del piano di abbonamento. I documenti riservati cifrati sono eliminati entro 30 giorni dalla richiesta di cancellazione. Gli elementi spostati nel Cestino sono recuperabili per 30 giorni, poi cancellati definitivamente.
          </p>

          <h3 className="text-lg font-medium mt-6">2.5 Diritti dell'Interessato</h3>
          <p className="text-muted-foreground leading-relaxed">In conformità al GDPR, l'utente ha diritto a:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li><strong>Accesso</strong> ai propri dati personali (Art. 15)</li>
            <li><strong>Rettifica</strong> dei dati inesatti (Art. 16)</li>
            <li><strong>Cancellazione</strong> dei dati ("diritto all'oblio", Art. 17)</li>
            <li><strong>Limitazione</strong> del trattamento (Art. 18)</li>
            <li><strong>Portabilità</strong> dei dati in formato strutturato (Art. 20)</li>
            <li><strong>Opposizione</strong> al trattamento (Art. 21)</li>
            <li><strong>Revoca del consenso</strong> in qualsiasi momento (Art. 7.3)</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">
            Per esercitare i propri diritti, scrivere a: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a>.
          </p>

          <h3 className="text-lg font-medium mt-6">2.6 Trasferimento Dati</h3>
          <p className="text-muted-foreground leading-relaxed">
            I dati sono conservati su server situati nell'Unione Europea. Qualora fosse necessario il trasferimento verso paesi terzi, questo avverrà esclusivamente in conformità al Capo V del GDPR, mediante clausole contrattuali tipo approvate dalla Commissione Europea.
          </p>

          <h3 className="text-lg font-medium mt-6">2.7 Sicurezza</h3>
          <p className="text-muted-foreground leading-relaxed">
            Adottiamo misure tecniche e organizzative adeguate: cifratura in transito (HTTPS/TLS), cifratura a riposo AES-256-GCM con chiave derivata dalla passphrase dell'utente per backup e documenti riservati (non leggibili dai nostri server), autenticazione a più fattori (WebAuthn/passkey/biometrica), Row Level Security, URL firmati a scadenza per i file privati, intestazioni di sicurezza HTTP (CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy) e monitoraggio continuo degli accessi. Gli altri contenuti (memorie, chat, foto) non sono cifrati end-to-end e restano tecnicamente leggibili dal server.
          </p>

          <h3 className="text-lg font-medium mt-6">2.8 Autorità di Controllo</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'utente ha il diritto di presentare reclamo al Garante per la Protezione dei Dati Personali (<a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">www.garanteprivacy.it</a>).
          </p>
        </section>

        {/* ── SEZIONE 3: COOKIE POLICY ── */}
        <section className="mb-12 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">3. Cookie Policy</h2>

          <h3 className="text-lg font-medium mt-6">3.1 Cosa sono i Cookie</h3>
          <p className="text-muted-foreground leading-relaxed">
            I cookie sono piccoli file di testo memorizzati sul dispositivo dell'utente durante la navigazione. Utilizziamo esclusivamente cookie tecnici necessari al funzionamento del Servizio.
          </p>

          <h3 className="text-lg font-medium mt-6">3.2 Cookie Utilizzati</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-muted-foreground border border-border rounded-lg">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-3 font-medium">Tipo</th>
                  <th className="text-left p-3 font-medium">Finalità</th>
                  <th className="text-left p-3 font-medium">Durata</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="p-3">Sessione autenticazione</td>
                  <td className="p-3">Mantenere l'utente autenticato</td>
                  <td className="p-3">Sessione</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="p-3">Preferenze tema</td>
                  <td className="p-3">Salvare la preferenza chiaro/scuro</td>
                  <td className="p-3">1 anno</td>
                </tr>
                <tr className="border-b border-border">
                  <td className="p-3">Preferenze lingua</td>
                  <td className="p-3">Salvare la lingua selezionata</td>
                  <td className="p-3">1 anno</td>
                </tr>
                <tr>
                  <td className="p-3">Accettazione termini</td>
                  <td className="p-3">Registrare l'accettazione dei termini</td>
                  <td className="p-3">Permanente</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className="text-lg font-medium mt-6">3.3 Nessun Cookie di Profilazione</h3>
          <p className="text-muted-foreground leading-relaxed font-medium">
            🔒 NON utilizziamo cookie di profilazione, cookie pubblicitari o cookie di terze parti a scopo di marketing. NON VENDIAMO LE VOSTRE INFORMAZIONI.
          </p>

          <h3 className="text-lg font-medium mt-6">3.4 Gestione dei Cookie</h3>
          <p className="text-muted-foreground leading-relaxed">
            Poiché utilizziamo esclusivamente cookie tecnici necessari, non è richiesto il consenso preventivo ai sensi dell'Art. 122 del Codice Privacy. L'utente può comunque disabilitare i cookie tramite le impostazioni del proprio browser, ma ciò potrebbe compromettere il funzionamento del Servizio.
          </p>
        </section>

        {/* ── SEZIONE 4: CONTATTI ── */}
        <section className="mb-8 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">4. Contatti</h2>
          <p className="text-muted-foreground leading-relaxed">
            Per qualsiasi domanda relativa alla presente informativa, è possibile contattarci a:
          </p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Email: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a></li>
            <li>Sito web: <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a></li>
          </ul>
        </section>

        <LegalAcceptanceButtons documentKey="privacy-terms" documentLabel="Privacy, Termini e Cookie Policy" />

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          © 2025–2030 E.T. (Eterny Twin) — Tutti i diritti riservati
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default PrivacyTerms;
