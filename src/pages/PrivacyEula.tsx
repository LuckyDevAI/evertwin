import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield } from "lucide-react";
import AppFooter from "@/components/AppFooter";
import SEOHead from "@/components/SEOHead";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";
import ServicePrivacyDetails from '@/components/legal/ServicePrivacyDetails';
import AITransparencyTerms from '@/components/legal/AITransparencyTerms';

const PrivacyEula = () => {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const eulaRef = useRef<HTMLDivElement>(null);
  const privacyRef = useRef<HTMLDivElement>(null);
  const termsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fallback robusto: gli anchor #eula/#privacy/#terms devono sempre portare
    // alla sezione corretta anche se il ref non è ancora montato o se il
    // browser non gestisce nativamente il jump (es. SPA navigation interna).
    if (!hash) return;
    const key = hash.replace("#", "").toLowerCase();
    const refMap: Record<string, React.RefObject<HTMLDivElement>> = {
      eula: eulaRef,
      privacy: privacyRef,
      terms: termsRef,
    };
    const ref = refMap[key];

    const tryScroll = (attempt = 0) => {
      // 1) prova con il ref React
      if (ref?.current) {
        ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      // 2) fallback con getElementById (id presenti nel DOM)
      const el = document.getElementById(key);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      // 3) retry fino a 1.5s (contenuti potrebbero non essere ancora montati)
      if (attempt < 15) {
        setTimeout(() => tryScroll(attempt + 1), 100);
      } else {
        // 4) ultimo fallback: torna in cima per evitare schermo vuoto
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    tryScroll();
  }, [hash]);


  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        title="Privacy, EULA e Termini"
        description="Informativa sulla privacy, contratto di licenza (EULA) e termini di servizio di Gemello AGI."
        path="/privacy-eula"
      />
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Privacy, Termini & EULA
            </h1>
            <p className="text-sm text-muted-foreground">Ultimo aggiornamento: 4 dicembre 2026</p>
          </div>
        </div>

        {/* Quick nav */}
        <div className="flex flex-wrap gap-2 mb-8">
          <a href="#terms" className="px-3 py-1.5 text-sm rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Termini di Servizio</a>
          <a href="#privacy" className="px-3 py-1.5 text-sm rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Privacy Policy</a>
          <a href="#ios-app" className="px-3 py-1.5 text-sm rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">Apple App Store Terms</a>
          <a href="#eula" className="px-3 py-1.5 text-sm rounded-full border border-border bg-secondary/50 hover:text-foreground transition-colors">EULA</a>
        </div>

        {/* ── TERMINI DI SERVIZIO ── */}
        <div ref={termsRef} id="terms" className="scroll-mt-20">
          <section className="mb-12 space-y-4">
            <h2 className="text-2xl font-semibold border-b border-border pb-2">Termini di Servizio</h2>

            <h3 className="text-lg font-medium mt-6">1. Accettazione dei Termini</h3>
            <p className="text-muted-foreground leading-relaxed">
              Accedendo e utilizzando la piattaforma Gemello AGI (di seguito "Servizio"), fornita da E.T. – Eterny Twin (di seguito "Titolare"), l'utente accetta integralmente i presenti Termini di Servizio. Se non si accettano tali condizioni, è necessario interrompere immediatamente l'uso del Servizio.
            </p>

            <h3 className="text-lg font-medium mt-6">2. Descrizione del Servizio</h3>
            <p className="text-muted-foreground leading-relaxed">
              Gemello AGI è una piattaforma digitale che consente agli utenti di creare e gestire un gemello digitale personale, archiviare memorie (testo, audio, foto, video), clonare la propria voce tramite intelligenza artificiale, gestire la propria eredità digitale e interagire con un gemello digitale personalizzato.
            </p>

            <h3 className="text-lg font-medium mt-6">3. Registrazione e Account</h3>
            <p className="text-muted-foreground leading-relaxed">
              Per utilizzare il Servizio è necessario creare un account fornendo informazioni veritiere e aggiornate. L'utente è responsabile della riservatezza delle proprie credenziali e di tutte le attività svolte tramite il proprio account.
            </p>

            <h3 className="text-lg font-medium mt-6">4. Contenuti dell'Utente</h3>
            <p className="text-muted-foreground leading-relaxed">
              L'utente mantiene la piena titolarità dei contenuti caricati sulla piattaforma. Concede al Titolare una licenza limitata, non esclusiva e revocabile per l'elaborazione tecnica necessaria all'erogazione del Servizio.
            </p>

            <h3 className="text-lg font-medium mt-6">5. Limitazione di Responsabilità</h3>
            <p className="text-muted-foreground leading-relaxed">
              Il Servizio è fornito "così com'è" senza garanzie di alcun tipo. Il Titolare non sarà responsabile per danni indiretti, incidentali o consequenziali derivanti dall'uso del Servizio.
            </p>

            <h3 className="text-lg font-medium mt-6">6. Modifiche e Risoluzione</h3>
            <p className="text-muted-foreground leading-relaxed">
              Il Titolare si riserva il diritto di modificare i presenti Termini. L'utente può cancellare il proprio account in qualsiasi momento dalle impostazioni del profilo.
            </p>
          </section>
        </div>

        {/* ── PRIVACY POLICY (GDPR) ── */}
        <div ref={privacyRef} id="privacy" className="scroll-mt-20">
          <section className="mb-12 space-y-4">
            <h2 className="text-2xl font-semibold border-b border-border pb-2">Informativa sulla Privacy (GDPR)</h2>

            <h3 className="text-lg font-medium mt-6">Titolare del Trattamento</h3>
            <p className="text-muted-foreground leading-relaxed">
              E.T. – Eterny Twin — <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">info@mailcripty.com</a>
            </p>

            <h3 className="text-lg font-medium mt-6">Categorie di Dati Personali</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Dati identificativi:</strong> durante la registrazione vengono richiesti esclusivamente email e password. Nome, cognome, data di nascita e altri dati possono essere aggiunti volontariamente dal profilo dopo l'accesso. Il numero di telefono non viene mai richiesto né raccolto.</li>
              <li><strong>Contenuti generati:</strong> memorie, foto, video, audio, storie</li>
              <li><strong>Campioni vocali personali:</strong> forniti con autorizzazione esplicita per la clonazione; l’articolo 9 GDPR si applica quando il trattamento serve a identificare univocamente una persona.</li>
              <li><strong>Documenti personali caricati dall'utente:</strong> archiviati in spazio privato e cifrati con AES-256-GCM tramite una chiave derivata dalla passphrase scelta dall'utente. Non sono richiesti né trattati dati sanitari o medici: l'utente è tenuto a non caricare referti o informazioni cliniche.</li>
              <li><strong>Dati tecnici:</strong> IP, browser, sistema operativo, log di accesso</li>
              <li><strong>Eredità digitale:</strong> informazioni sugli eredi designati</li>
            </ul>

            <h3 className="text-lg font-medium mt-6">Finalità e Basi Giuridiche</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-muted-foreground border border-border rounded-lg">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-medium">Finalità</th>
                    <th className="text-left p-3 font-medium">Base Giuridica</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border"><td className="p-3">Erogazione del Servizio</td><td className="p-3">Art. 6.1.b</td></tr>
                  <tr className="border-b border-border"><td className="p-3">Clonazione vocale</td><td className="p-3">Consenso; Art. 9.2.a se finalizzato all’identificazione univoca</td></tr>
                  <tr className="border-b border-border"><td className="p-3">Invio contenuti a provider AI</td><td className="p-3">Art. 6.1.a (consenso revocabile)</td></tr>
                  <tr className="border-b border-border"><td className="p-3">Notifiche push (OneSignal)</td><td className="p-3">Art. 6.1.a</td></tr>
                  <tr className="border-b border-border"><td className="p-3">Sicurezza, analytics</td><td className="p-3">Art. 6.1.f</td></tr>
                  <tr className="border-b border-border"><td className="p-3">Marketing diretto</td><td className="p-3">Art. 6.1.a</td></tr>
                  <tr><td className="p-3">Obblighi fiscali</td><td className="p-3">Art. 6.1.c</td></tr>
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-medium mt-6">Conservazione</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
              <li>Account: durata contratto + 5 anni</li>
              <li>Contenuti: fino a cancellazione account</li>
              <li>Documenti personali cifrati: eliminati entro 30 gg dalla richiesta</li>
              <li>Campioni vocali: fino a revoca consenso</li>
              <li>Log tecnici: max 12 mesi</li>
              <li>Cestino (soft-delete): recupero entro 30 gg, poi cancellazione definitiva</li>
            </ul>

            <h3 className="text-lg font-medium mt-6">Diritti dell'Interessato (Artt. 15-22)</h3>
            <p className="text-muted-foreground leading-relaxed">
              Accesso, rettifica, cancellazione, limitazione, portabilità, opposizione, revoca del consenso. Per esercitarli: <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">info@mailcripty.com</a>.
            </p>

            <h3 className="text-lg font-medium mt-6">Fornitori e destinatari dei dati</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-muted-foreground border border-border rounded-lg">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-medium">Fornitore</th>
                    <th className="text-left p-3 font-medium">Dati trattati</th>
                    <th className="text-left p-3 font-medium">Finalità e conservazione</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border">
                    <td className="p-3">Lovable Cloud</td>
                    <td className="p-3">Account, contenuti, file, log</td>
                    <td className="p-3">Hosting database, autenticazione e archiviazione. Conservati fino alla cancellazione dell'account.</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3">Google Gemini e MiniMax (tramite Lovable AI Gateway)</td>
                    <td className="p-3">Testo, trascrizioni e contesto personale della funzione, inclusi ricordi e dati del profilo nella chat del gemello</td>
                    <td className="p-3">Generazione delle risposte, dopo consenso revocabile. Cronologia nell’account; trattamento del fornitore secondo le sue condizioni.</td>
                  </tr>
                  <tr className="border-b border-border">
                    <td className="p-3">OneSignal (USA, SCC)</td>
                    <td className="p-3">Identificativo del dispositivo, token push, ID utente interno, lingua e piattaforma</td>
                    <td className="p-3">Invio delle notifiche push. Dati cancellati alla disattivazione delle notifiche o alla chiusura dell'account.</td>
                  </tr>
                  <tr>
                    <td className="p-3">ElevenLabs (USA, SCC)</td>
                    <td className="p-3">Testo da sintetizzare e campioni vocali per la clonazione autorizzata</td>
                    <td className="p-3">Sintesi vocale personalizzata. Solo con consenso esplicito; cancellati alla revoca.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="text-lg font-medium mt-6">Sicurezza</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
              <li>Cifratura <strong>in transito</strong> (HTTPS/TLS) per tutte le comunicazioni</li>
              <li>Cifratura <strong>a riposo</strong> AES-256-GCM per backup <code>.gdtwin</code> e documenti personali, con chiave derivata via PBKDF2-SHA256 (100.000 iterazioni) dalla passphrase dell'utente: questi contenuti non sono leggibili dai nostri server</li>
              <li>Gli altri contenuti (memorie, chat, foto) sono cifrati a riposo dal provider di archiviazione ma <strong>tecnicamente leggibili dal server</strong>: per questo <em>non</em> li descriviamo come cifratura end-to-end</li>
              <li>Autenticazione a più fattori con WebAuthn/passkey (ECDSA P-256)</li>
              <li>Row Level Security: separazione dei dati fra utenti applicata lato server</li>
              <li>File in bucket privati accessibili solo tramite URL firmati a scadenza breve (1 ora)</li>
              <li>Intestazioni di sicurezza HTTP attive (CSP, HSTS, frame-ancestors, nosniff, Referrer-Policy, Permissions-Policy)</li>
            </ul>

            <h3 className="text-lg font-medium mt-6">Autorità di Controllo</h3>
            <p className="text-muted-foreground leading-relaxed">
              Garante per la Protezione dei Dati Personali — <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">www.garanteprivacy.it</a>
            </p>

            <h3 className="text-lg font-medium mt-6">Cookie Policy</h3>
            <p className="text-muted-foreground leading-relaxed">
              Utilizziamo cookie e memoria del dispositivo per accesso e preferenze. Le statistiche Lovable non usano cookie; i contenuti esterni possono utilizzare strumenti propri, come descritto di seguito. Non vendiamo informazioni personali.
            </p>
            <ServicePrivacyDetails />
          </section>
        </div>

        {/* ── App iOS ── */}
        <div id="ios-app" className="scroll-mt-20">
          <section className="mb-12 space-y-4">
            <h2 className="text-2xl font-semibold border-b border-border pb-2">Apple App Store Terms</h2>

            <p className="text-muted-foreground leading-relaxed">
              Questa sezione descrive il comportamento dell'applicazione <strong>Gemello AGI</strong> distribuita tramite Apple App Store, in conformità con le linee guida Apple (Guideline 5.1.1, 3.1.1, 1.4.1).
            </p>

            <h3 className="text-lg font-medium mt-6">1. Dati raccolti in fase di registrazione</h3>
            <p className="text-muted-foreground leading-relaxed">
              La registrazione richiede esclusivamente <strong>email</strong> e <strong>password</strong>. Non viene raccolto il numero di telefono né altri dati personali non strettamente necessari al funzionamento del Servizio.
            </p>

            <h3 className="text-lg font-medium mt-6">2. Comunicazioni</h3>
            <p className="text-muted-foreground leading-relaxed">
              Tutte le comunicazioni (conferma account, recupero password, promemoria, codici OTP per eredi e backup, newsletter opzionale) avvengono esclusivamente via <strong>email</strong>. Nessun SMS, nessuna telefonata.
            </p>

            <h3 className="text-lg font-medium mt-6">3. Acquisti in-app (IAP)</h3>
            <p className="text-muted-foreground leading-relaxed">
              Sull'app iOS gli acquisti in-app sono gestiti <strong>esclusivamente tramite Apple In-App Purchase</strong> e riguardano <strong>esclusivamente l'espansione dello spazio di archiviazione cloud</strong> (Apple Guideline 3.1.1). I metodi di pagamento esterni (Stripe, Google Play) sono nascosti sull'app iOS nativa.
            </p>

            <h3 className="text-lg font-medium mt-6">4. Permessi richiesti</h3>
            <p className="text-muted-foreground leading-relaxed">
              I permessi (microfono, fotocamera, libreria foto, contatti, notifiche) vengono richiesti <strong>solo contestualmente</strong> al momento dell'uso effettivo della funzione, mai all'avvio dell'app. Ogni descrizione nel file <code>Info.plist</code> è in italiano e rimanda a questa pagina per chiarimenti.
            </p>

            <h3 className="text-lg font-medium mt-6">5. Intelligenza Artificiale e consenso esplicito</h3>
            <p className="text-muted-foreground leading-relaxed">
              Prima di inviare qualunque contenuto a provider AI di terze parti (Google Gemini, MiniMax via Lovable AI Gateway), l'app richiede un <strong>consenso esplicito</strong> dell'utente (Apple Guideline 5.1.1/i). Il consenso è revocabile in qualsiasi momento dalle impostazioni.
            </p>

            <h3 className="text-lg font-medium mt-6">6. Nessun dato sanitario</h3>
            <p className="text-muted-foreground leading-relaxed">
              L'app <strong>non raccoglie, non elabora e non archivia dati sanitari o medici</strong>. Le funzioni di fitness importano dati esclusivamente da Apple Fitness/Google Fit su richiesta dell'utente e non vengono trasmesse a server esterni.
            </p>

            <h3 className="text-lg font-medium mt-6">7. Avvertenze su contenuti non medici (Guideline 1.4.1)</h3>
            <p className="text-muted-foreground leading-relaxed">
              Le funzioni Dieta Smart e Workout Planner forniscono solo informazioni generali con disclaimer medico esplicito e riferimenti a fonti scientifiche (WHO, NIH, CDC, EFSA, Harvard Nutrition Source, FAO/WHO/UNU, Mifflin-St Jeor). Non sostituiscono il parere di un medico.
            </p>

            <h3 className="text-lg font-medium mt-6">8. Sicurezza e crittografia</h3>
            <p className="text-muted-foreground leading-relaxed">
              I backup esportabili <code>.gdtwin</code> sono crittografati con <strong>AES-256-GCM</strong>. Tutte le tabelle del database adottano Row-Level Security (RLS). Le sessioni hanno durata massima 30 giorni.
            </p>

            <h3 className="text-lg font-medium mt-6">9. Sicurezza dei minori (CSAE)</h3>
            <p className="text-muted-foreground leading-relaxed">
              Adottiamo una politica di <strong>tolleranza zero</strong> verso contenuti di abuso o sfruttamento minorile. Vedi la <a href="/csae-policy" className="text-primary hover:underline">CSAE Policy</a> per dettagli.
            </p>

            <h3 className="text-lg font-medium mt-6">10. Eliminazione account</h3>
            <p className="text-muted-foreground leading-relaxed">
              L'utente può eliminare il proprio account in qualsiasi momento dalle impostazioni del profilo (pulsante rosso "Elimina Account"). L'eliminazione comporta la rimozione a cascata di tutti i dati associati. Non sono previsti rimborsi per abbonamenti già attivati.
            </p>

            <h3 className="text-lg font-medium mt-6">11. Contatti e supporto</h3>
            <p className="text-muted-foreground leading-relaxed">
              Per qualsiasi richiesta privacy, supporto tecnico o esercizio dei diritti GDPR scrivi a <strong>info@mailcripty.com</strong>.
            </p>

            <h3 className="text-lg font-medium mt-8 pt-4 border-t border-border">12. Termini Specifici Apple App Store / Apple App Store Specific Terms</h3>
            <p className="text-xs text-muted-foreground italic">Applicabile solo agli utenti che scaricano l'Applicazione tramite Apple App Store. / Applies only to users who download the Application via the Apple App Store.</p>

            <h4 className="text-base font-medium mt-3">12.1 Riconoscimento / Acknowledgement</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il presente EULA è stipulato esclusivamente tra l'Utente e E.T. – Eterny Twin, e non con Apple Inc. Apple non è responsabile dell'Applicazione né dei suoi contenuti.<br/>
              <strong>EN:</strong> This EULA is concluded solely between the User and E.T. – Eterny Twin, and not with Apple Inc. Apple is not responsible for the Application or its content.
            </p>

            <h4 className="text-base font-medium mt-3">12.2 Ambito della Licenza / Scope of License</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Licenza non trasferibile, limitata all'uso su dispositivi Apple-branded di proprietà o controllati dall'Utente, conforme alle Usage Rules dell'App Store (incluso Family Sharing).<br/>
              <strong>EN:</strong> Non-transferable license, limited to use on Apple-branded devices owned or controlled by the User, in accordance with the App Store Usage Rules (including Family Sharing).
            </p>

            <h4 className="text-base font-medium mt-3">12.3 Manutenzione e Supporto / Maintenance & Support</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il Licenziante è l'unico responsabile di manutenzione e assistenza. Apple non ha alcun obbligo in merito.<br/>
              <strong>EN:</strong> The Licensor is solely responsible for maintenance and support. Apple has no obligation whatsoever in this regard.
            </p>

            <h4 className="text-base font-medium mt-3">12.4 Garanzia / Warranty</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> In caso di mancata conformità a una garanzia applicabile, l'Utente può notificarlo ad Apple, che potrà rimborsare il prezzo d'acquisto. Nessun altro obbligo di garanzia grava su Apple.<br/>
              <strong>EN:</strong> In the event of any failure of the Application to conform to any applicable warranty, the User may notify Apple, which may refund the purchase price. Apple has no other warranty obligation.
            </p>

            <h4 className="text-base font-medium mt-3">12.5 Reclami sul Prodotto / Product Claims</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il Licenziante (non Apple) è responsabile di reclami su responsabilità da prodotto, conformità normativa, consumatori e privacy.<br/>
              <strong>EN:</strong> The Licensor (not Apple) is responsible for product liability, regulatory compliance, consumer protection and privacy claims.
            </p>

            <h4 className="text-base font-medium mt-3">12.6 Proprietà Intellettuale / Intellectual Property</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> In caso di reclamo di terzi per violazione IP, il Licenziante (non Apple) è l'unico responsabile della difesa.<br/>
              <strong>EN:</strong> In the event of a third party IP infringement claim, the Licensor (not Apple) is solely responsible for the defense.
            </p>

            <h4 className="text-base font-medium mt-3">12.7 Conformità Legale / Legal Compliance</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> L'Utente dichiara di non risiedere in paesi soggetti a embargo USA e di non essere incluso in liste governative di soggetti proibiti (SDN List).<br/>
              <strong>EN:</strong> The User represents not residing in U.S. embargoed countries and not being listed on any U.S. Government prohibited parties list (SDN List).
            </p>

            <h4 className="text-base font-medium mt-3">12.8 Sviluppatore / Developer</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              E.T. – Eterny Twin — <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">info@mailcripty.com</a> — <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a>. Indirizzo postale completo su richiesta / Full postal address upon request.
            </p>

            <h4 className="text-base font-medium mt-3">12.9 Termini di Terze Parti / Third Party Terms</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> L'Utente si impegna a rispettare i termini di terze parti applicabili (es. operatore mobile, piani dati).<br/>
              <strong>EN:</strong> The User must comply with applicable third party terms (e.g. wireless carrier, data plans).
            </p>

            <h4 className="text-base font-medium mt-3">12.10 Beneficiario Terzo / Third Party Beneficiary</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Apple Inc. e le sue controllate sono <strong>beneficiari terzi</strong> del presente EULA e avranno diritto di farlo valere nei confronti dell'Utente.<br/>
              <strong>EN:</strong> Apple Inc. and its subsidiaries are <strong>third party beneficiaries</strong> of this EULA and shall have the right to enforce it against the User.
            </p>

            <h4 className="text-base font-medium mt-3">12.11 Abbonamenti via Apple ID / Subscriptions via Apple ID</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Sui dispositivi Apple, rinnovo, modifica e cancellazione degli abbonamenti avvengono dalle Impostazioni dell'Apple ID. Rimborsi soggetti alle policy Apple Media Services.<br/>
              <strong>EN:</strong> On Apple devices, subscription auto-renewal, changes and cancellation occur via Apple ID Settings. Refunds subject to Apple Media Services policies.
            </p>
          </section>
        </div>

        {/* ── EULA ── */}
        <div ref={eulaRef} id="eula" className="scroll-mt-20">
          <section className="mb-12 space-y-4">
            <h2 className="text-2xl font-semibold border-b border-border pb-2">EULA – Contratto di Licenza d'Uso</h2>

            <h3 className="text-lg font-medium mt-6">1. Concessione della Licenza</h3>
            <p className="text-muted-foreground leading-relaxed">
              Licenza <strong>non esclusiva, non trasferibile, revocabile e limitata</strong> per l'uso personale dell'Applicazione. Non sublicenziabile.
            </p>

            <h3 className="text-lg font-medium mt-6">2. Restrizioni d'Uso</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
              <li>No reverse-engineering, decompilazione o estrazione codice sorgente</li>
              <li>No utilizzo per scopi illegali o fraudolenti</li>
              <li>No cessione, sublicenza o trasferimento a terzi</li>
              <li>No bot, scraper o strumenti automatizzati</li>
              <li>Clonazione riservata alla propria voce; vietati impersonificazione, frode e usi ingannevoli</li>
            </ul>

            <h3 className="text-lg font-medium mt-6">3. Proprietà Intellettuale</h3>
            <p className="text-muted-foreground leading-relaxed">
              L'Applicazione è di proprietà esclusiva di E.T. – Eterny Twin. L'Utente mantiene la <strong>piena titolarità</strong> dei propri contenuti.
            </p>

            <h3 className="text-lg font-medium mt-6">4. AI e Clonazione Vocale</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
              <li>Le risposte AI non costituiscono consulenza professionale</li>
              <li>La clonazione della propria voce richiede un’autorizzazione esplicita separata</li>
              <li>Nessuna garanzia di accuratezza dei modelli AI</li>
            </ul>
            <AITransparencyTerms />

            <h3 className="text-lg font-medium mt-6">5. Abbonamenti</h3>
            <p className="text-muted-foreground leading-relaxed">
              Rinnovo automatico. Rimborso entro 14 giorni (diritto di recesso UE). Periodo di grazia di 30 giorni dopo cancellazione.
            </p>

            <h3 className="text-lg font-medium mt-6">6. Garanzie e Responsabilità</h3>
            <p className="text-muted-foreground leading-relaxed">
              Servizio fornito "così com'è". Responsabilità max: importo pagato nei 12 mesi precedenti.
            </p>

            <h3 className="text-lg font-medium mt-6">7. Legge Applicabile</h3>
            <p className="text-muted-foreground leading-relaxed">
              Legge italiana e diritto UE. Foro del consumatore (D.Lgs. 206/2005).
            </p>

            <h3 className="text-lg font-medium mt-6">8. Utilizzo del Microfono</h3>
            <p className="text-muted-foreground leading-relaxed">
              Il microfono è utilizzato per: (1) registrare messaggi vocali da inviare al tuo Gemello AGI, (2) dettare testi tramite riconoscimento vocale Speech-to-Text, (3) impartire comandi vocali al gemello digitale, (4) acquisire campioni audio per la clonazione della tua voce. Esempio: premi il pulsante 🎤 nella chat per registrare un messaggio vocale che verrà trascritto e inviato al tuo Gemello. L'audio può essere elaborato sul dispositivo o dai servizi di riconoscimento vocale del browser o del sistema operativo; i campioni destinati alla clonazione autorizzata sono inviati a ElevenLabs tramite TLS.
            </p>

            <h3 className="text-lg font-medium mt-6">9. Utilizzo della Fotocamera</h3>
            <p className="text-muted-foreground leading-relaxed">
              La fotocamera è utilizzata per: (1) scattare foto da impostare come immagine del profilo, (2) registrare video-ricordi da conservare nella tua galleria personale, (3) scansionare codici QR o a barre per le carte fedeltà. Esempio: nella sezione Profilo, tocca l'avatar per scattare una nuova foto profilo direttamente dalla fotocamera. Le immagini e i video acquisiti sono salvati in modo crittografato nel tuo archivio privato e non vengono mai condivisi con terze parti.
            </p>

            <h3 className="text-lg font-medium mt-6">10. Accesso alla Libreria Foto</h3>
            <p className="text-muted-foreground leading-relaxed">
              L'accesso alla libreria fotografica del dispositivo è utilizzato per: (1) selezionare un'immagine esistente da impostare come foto del profilo, (2) caricare foto e immagini nella galleria dei ricordi personali del Gemello AGI, (3) allegare immagini ai documenti personali non sanitari o alle esperienze lavorative. Esempio: nella sezione Ricordi, tocca "Aggiungi ricordo" e seleziona una foto dalla tua galleria per conservarla nel tuo archivio digitale. Le immagini selezionate vengono caricate in modo crittografato (TLS) e archiviate nel tuo spazio privato; non vengono mai condivise con terze parti né utilizzate per finalità diverse da quelle indicate.
            </p>

            <h3 className="text-lg font-medium mt-6">11. Utilizzo della Posizione</h3>
            <p className="text-muted-foreground leading-relaxed">
              La posizione del dispositivo è utilizzata esclusivamente per: (1) fornire previsioni meteo localizzate nella sezione Meteo dell'app, (2) personalizzare i suggerimenti del gemello digitale in base alla tua area geografica. Esempio: apri la sezione Meteo per visualizzare automaticamente le condizioni atmosferiche e le previsioni della tua zona attuale. La posizione viene rilevata in tempo reale solo quando richiesto dall'utente, non viene mai tracciata in background, e le coordinate non vengono salvate sui nostri server né condivise con terze parti.
            </p>

            <h3 className="text-lg font-medium mt-6">12. Salvataggio nella Libreria Foto</h3>
            <p className="text-muted-foreground leading-relaxed">
              Il salvataggio nella libreria fotografica del dispositivo è utilizzato per: (1) esportare foto dei ricordi dal tuo archivio digitale alla galleria del dispositivo, (2) salvare immagini generate o elaborate dal gemello digitale, (3) scaricare documenti personali non sanitari o screenshot delle tue attività. Esempio: nella galleria dei Ricordi, tocca il pulsante di download su un'immagine per salvarla direttamente nella libreria foto del tuo dispositivo. Le immagini vengono salvate esclusivamente su richiesta esplicita dell'utente e non vengono mai condivise con terze parti.
            </p>

            <h3 className="text-lg font-medium mt-8 pt-4 border-t border-border">13. Termini Specifici Apple App Store / Apple App Store Specific Terms</h3>
            <p className="text-xs text-muted-foreground italic">Applicabile solo agli utenti che scaricano l'Applicazione tramite Apple App Store. / Applies only to users who download the Application via the Apple App Store.</p>

            <h4 className="text-base font-medium mt-3">13.1 Riconoscimento / Acknowledgement</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il presente EULA è stipulato esclusivamente tra l'Utente e E.T. – Eterny Twin, e non con Apple Inc. Apple non è responsabile dell'Applicazione né dei suoi contenuti.<br/>
              <strong>EN:</strong> This EULA is concluded solely between the User and E.T. – Eterny Twin, and not with Apple Inc. Apple is not responsible for the Application or its content.
            </p>

            <h4 className="text-base font-medium mt-3">13.2 Ambito della Licenza / Scope of License</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Licenza non trasferibile, limitata all'uso su dispositivi Apple-branded di proprietà o controllati dall'Utente, conforme alle Usage Rules dell'App Store (incluso Family Sharing).<br/>
              <strong>EN:</strong> Non-transferable license, limited to use on Apple-branded devices owned or controlled by the User, in accordance with the App Store Usage Rules (including Family Sharing).
            </p>

            <h4 className="text-base font-medium mt-3">13.3 Manutenzione e Supporto / Maintenance & Support</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il Licenziante è l'unico responsabile di manutenzione e assistenza. Apple non ha alcun obbligo in merito.<br/>
              <strong>EN:</strong> The Licensor is solely responsible for maintenance and support. Apple has no obligation whatsoever in this regard.
            </p>

            <h4 className="text-base font-medium mt-3">13.4 Garanzia / Warranty</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> In caso di mancata conformità a una garanzia applicabile, l'Utente può notificarlo ad Apple, che potrà rimborsare il prezzo d'acquisto. Nessun altro obbligo di garanzia grava su Apple.<br/>
              <strong>EN:</strong> In the event of any failure of the Application to conform to any applicable warranty, the User may notify Apple, which may refund the purchase price. Apple has no other warranty obligation.
            </p>

            <h4 className="text-base font-medium mt-3">13.5 Reclami sul Prodotto / Product Claims</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Il Licenziante (non Apple) è responsabile di reclami su responsabilità da prodotto, conformità normativa, consumatori e privacy.<br/>
              <strong>EN:</strong> The Licensor (not Apple) is responsible for product liability, regulatory compliance, consumer protection and privacy claims.
            </p>

            <h4 className="text-base font-medium mt-3">13.6 Proprietà Intellettuale / Intellectual Property</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> In caso di reclamo di terzi per violazione IP, il Licenziante (non Apple) è l'unico responsabile della difesa.<br/>
              <strong>EN:</strong> In the event of a third party IP infringement claim, the Licensor (not Apple) is solely responsible for the defense.
            </p>

            <h4 className="text-base font-medium mt-3">13.7 Conformità Legale / Legal Compliance</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> L'Utente dichiara di non risiedere in paesi soggetti a embargo USA e di non essere incluso in liste governative di soggetti proibiti (SDN List).<br/>
              <strong>EN:</strong> The User represents not residing in U.S. embargoed countries and not being listed on any U.S. Government prohibited parties list (SDN List).
            </p>

            <h4 className="text-base font-medium mt-3">13.8 Sviluppatore / Developer</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              E.T. – Eterny Twin — <a href="mailto:info@mailcripty.com" className="text-primary hover:underline">info@mailcripty.com</a> — <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a>. Indirizzo postale completo su richiesta / Full postal address upon request.
            </p>

            <h4 className="text-base font-medium mt-3">13.9 Termini di Terze Parti / Third Party Terms</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> L'Utente si impegna a rispettare i termini di terze parti applicabili (es. operatore mobile, piani dati).<br/>
              <strong>EN:</strong> The User must comply with applicable third party terms (e.g. wireless carrier, data plans).
            </p>

            <h4 className="text-base font-medium mt-3">13.10 Beneficiario Terzo / Third Party Beneficiary</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Apple Inc. e le sue controllate sono <strong>beneficiari terzi</strong> del presente EULA e avranno diritto di farlo valere nei confronti dell'Utente.<br/>
              <strong>EN:</strong> Apple Inc. and its subsidiaries are <strong>third party beneficiaries</strong> of this EULA and shall have the right to enforce it against the User.
            </p>

            <h4 className="text-base font-medium mt-3">13.11 Abbonamenti via Apple ID / Subscriptions via Apple ID</h4>
            <p className="text-muted-foreground leading-relaxed text-sm">
              <strong>IT:</strong> Sui dispositivi Apple, rinnovo, modifica e cancellazione degli abbonamenti avvengono dalle Impostazioni dell'Apple ID. Rimborsi soggetti alle policy Apple Media Services.<br/>
              <strong>EN:</strong> On Apple devices, subscription auto-renewal, changes and cancellation occur via Apple ID Settings. Refunds subject to Apple Media Services policies.
            </p>
          </section>
        </div>

        <LegalAcceptanceButtons documentKey="privacy-eula" documentLabel="Privacy, EULA e Termini" />

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          © 2026 E.T. (Eterny Twin) — Tutti i diritti riservati
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default PrivacyEula;
