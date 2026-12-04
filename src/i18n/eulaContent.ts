/**
 * EULA content — official versions: Italian (it) and English (en).
 * Other languages fall back to English with a notice.
 */

export type EulaLocale = 'it' | 'en';

export interface EulaSection {
  title: string;
  /** HTML string (sanitized — we control all content) */
  body: string;
}

export interface EulaContent {
  pageTitle: string;
  subtitle: string;
  lastUpdated: string;
  backHome: string;
  fallbackNotice?: string; // shown when user's lang ≠ it/en
  sections: EulaSection[];
  footer: string;
}

const it: EulaContent = {
  pageTitle: "EULA – Contratto di Licenza d'Uso",
  subtitle: "End-User License Agreement",
  lastUpdated: "Ultimo aggiornamento: 4 dicembre 2026",
  backHome: "← Torna alla Home",
  footer: "© 2026 E.T. (Eterny Twin) — Tutti i diritti riservati",
  sections: [
    {
      title: "1. Definizioni",
      body: `<ul class="list-disc list-inside space-y-2 ml-4">
        <li><strong>"Applicazione"</strong> o <strong>"Servizio"</strong>: la piattaforma Gemello AGI, accessibile via web e app mobile</li>
        <li><strong>"Licenziante"</strong>: E.T. – Eterny Twin, proprietario e sviluppatore dell'Applicazione</li>
        <li><strong>"Utente"</strong> o <strong>"Licenziatario"</strong>: qualsiasi persona fisica che accede e utilizza l'Applicazione</li>
        <li><strong>"Contenuti Utente"</strong>: qualsiasi materiale caricato, creato o generato dall'Utente tramite l'Applicazione</li>
      </ul>`,
    },
    {
      title: "2. Concessione della Licenza",
      body: `<p>Il Licenziante concede all'Utente una licenza <strong>non esclusiva, non trasferibile, revocabile e limitata</strong> per l'uso dell'Applicazione ai sensi del presente contratto. La licenza è personale e non può essere sublicenziata, venduta o ceduta a terzi.</p>`,
    },
    {
      title: "3. Restrizioni d'Uso",
      body: `<p>L'Utente si impegna a NON:</p>
      <ul class="list-disc list-inside space-y-2 ml-4">
        <li>Copiare, modificare, decompilare, disassemblare o tentare di estrarre il codice sorgente</li>
        <li>Utilizzare l'Applicazione per scopi illegali, fraudolenti o in violazione di diritti di terzi</li>
        <li>Cedere, sublicenziare o trasferire la propria licenza a terzi</li>
        <li>Utilizzare bot, scraper o strumenti automatizzati</li>
        <li>Tentare di aggirare le misure di sicurezza o accedere ad account altrui</li>
        <li>Caricare contenuti illeciti, diffamatori, osceni o che violino la proprietà intellettuale di terzi</li>
        <li>Clonare voci diverse dalla propria o usare contenuti sintetici per impersonificazione, frode o inganno</li>
      </ul>`,
    },
    {
      title: "4. Proprietà Intellettuale",
      body: `<h3 class="text-lg font-medium mt-2">4.1 Diritti del Licenziante</h3>
      <p>L'Applicazione, inclusi design, codice, algoritmi AI, marchi, loghi e documentazione, è di proprietà esclusiva del Licenziante ed è protetta dalle leggi italiane, europee e internazionali. Nessun diritto di proprietà viene trasferito all'Utente.</p>
      <h3 class="text-lg font-medium mt-4">4.2 Diritti dell'Utente sui Contenuti</h3>
      <p>L'Utente mantiene la <strong>piena titolarità</strong> dei Contenuti Utente. L'Utente concede al Licenziante una licenza tecnica limitata, necessaria esclusivamente per l'erogazione del Servizio (archiviazione, elaborazione, visualizzazione).</p>`,
    },
    {
      title: "5. Piani di Abbonamento",
      body: `<p>L'Applicazione offre diversi piani di abbonamento (gratuito e a pagamento). I prezzi e le condizioni sono indicati nella sezione dedicata e possono essere modificati con preavviso di 30 giorni.</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Il rinnovo è automatico salvo disdetta prima della scadenza</li>
        <li>Il rimborso è disponibile entro 14 giorni dall'acquisto (diritto di recesso UE)</li>
        <li>La cancellazione non comporta la perdita immediata dei dati (periodo di grazia di 30 giorni)</li>
      </ul>`,
    },
    {
      title: "6. Funzionalità di Intelligenza Artificiale",
      body: `<p>Nelle funzioni AI l'Utente interagisce con un sistema automatizzato, non con una persona. Questa informazione riguarda la trasparenza prevista dall'articolo 50 del Regolamento (UE) 2024/1689 (AI Act), non costituisce una certificazione di conformità né sostituisce la marcatura tecnica dei contenuti.</p>
      <ul class="list-disc list-inside space-y-2 ml-4">
        <li>Le risposte AI non costituiscono consulenza professionale (medica, legale, finanziaria)</li>
        <li>La clonazione vocale richiede consenso esplicito e può essere usata solo per la propria voce</li>
        <li>I modelli AI possono produrre risultati imprecisi; il Licenziante non ne garantisce l'accuratezza</li>
        <li>Telfy e la voce del gemello riproducono audio sintetico, anche con voce clonata; le chiamate sono simulate</li>
        <li>Se condivide contenuti sintetici, l'Utente deve renderne chiara la natura artificiale, senza presentarli come autentici</li>
        <li>Avvocato AI e Dieta Smart forniscono informazioni generali, non pareri professionali, diagnosi o prescrizioni; verificare le informazioni importanti con un professionista</li>
        <li>Non inserire dati sanitari o medici. I campioni vocali sono dati personali; l'Art. 9 GDPR si applica se trattati per identificare univocamente una persona</li>
      </ul>`,
    },
    {
      title: "7. Eredità Digitale",
      body: `<p>L'Applicazione offre funzionalità di gestione dell'eredità digitale. L'Utente è l'unico responsabile della corretta configurazione delle impostazioni. Il Licenziante non è responsabile per accessi non autorizzati dovuti a configurazioni errate.</p>`,
    },
    {
      title: "8. Garanzie e Limitazione di Responsabilità",
      body: `<p>L'Applicazione è fornita <strong>"così com'è"</strong> e <strong>"come disponibile"</strong>, senza garanzie esplicite o implicite.</p>
      <p>Il Licenziante non sarà responsabile per:</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Danni indiretti, incidentali, speciali o consequenziali</li>
        <li>Perdita di dati dovuta a cause di forza maggiore</li>
        <li>Interruzioni temporanee del Servizio per manutenzione</li>
        <li>Azioni di terzi che violino la sicurezza del sistema</li>
      </ul>
      <p>La responsabilità complessiva non potrà superare l'importo pagato nei 12 mesi precedenti l'evento dannoso.</p>`,
    },
    {
      title: "9. Risoluzione",
      body: `<ul class="list-disc list-inside space-y-2 ml-4">
        <li>L'Utente può risolvere il contratto in qualsiasi momento cancellando il proprio account</li>
        <li>Il Licenziante può sospendere o terminare la licenza in caso di violazione, con preavviso di 15 giorni quando possibile</li>
        <li>In caso di risoluzione, l'Utente avrà 30 giorni per esportare i propri Contenuti</li>
        <li>Le sezioni relative a Proprietà Intellettuale, Limitazione di Responsabilità e Legge Applicabile sopravvivono alla risoluzione</li>
      </ul>`,
    },
    {
      title: "10. Legge Applicabile e Foro Competente",
      body: `<p>Il presente contratto è regolato dalla legge italiana e dal diritto UE. Sarà competente il Foro del luogo di residenza del consumatore (D.Lgs. 206/2005), ovvero, per gli utenti non consumatori, il Foro del Licenziante.</p>`,
    },
    {
      title: "11. Risoluzione Alternativa delle Controversie",
      body: `<p>Ai sensi del Regolamento (UE) n. 524/2013, l'Utente consumatore può ricorrere alla piattaforma ODR: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">ec.europa.eu/consumers/odr</a>.</p>`,
    },
    {
      title: "12. Contatti",
      body: `<p>Per qualsiasi domanda relativa al presente EULA:</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Email: <a href="mailto:info@mailcripty.com" class="text-primary hover:underline">info@mailcripty.com</a></li>
        <li>Sito web: <a href="https://gemellodigitale.io" class="text-primary hover:underline">gemellodigitale.io</a></li>
        <li>Indirizzo: E.T. – Eterny Twin, Italia (indirizzo postale completo su richiesta)</li>
      </ul>`,
    },
    {
      title: "13. Termini Specifici Apple App Store",
      body: `<p class="text-xs italic">Applicabile solo agli utenti che scaricano l'Applicazione tramite Apple App Store.</p>
      <h3 class="text-base font-medium mt-3">13.1 Riconoscimento</h3>
      <p>Il presente EULA è stipulato esclusivamente tra l'Utente e il Licenziante, non con Apple Inc. Apple non è responsabile dell'Applicazione né dei suoi contenuti.</p>
      <h3 class="text-base font-medium mt-3">13.2 Ambito della Licenza</h3>
      <p>Licenza non trasferibile per uso su dispositivi Apple-branded di proprietà o controllati dall'Utente, conforme alle Usage Rules dell'App Store, incluso Family Sharing.</p>
      <h3 class="text-base font-medium mt-3">13.3 Manutenzione e Supporto</h3>
      <p>Il Licenziante è l'unico responsabile. Apple non ha alcun obbligo di fornire servizi di manutenzione o supporto.</p>
      <h3 class="text-base font-medium mt-3">13.4 Garanzia</h3>
      <p>In caso di mancata conformità a una garanzia applicabile, l'Utente può notificarlo ad Apple, che potrà rimborsare il prezzo d'acquisto. Apple non ha altri obblighi di garanzia.</p>
      <h3 class="text-base font-medium mt-3">13.5 Reclami sul Prodotto</h3>
      <p>Il Licenziante (non Apple) è responsabile di reclami su responsabilità da prodotto, conformità normativa, consumatori e privacy.</p>
      <h3 class="text-base font-medium mt-3">13.6 Proprietà Intellettuale</h3>
      <p>In caso di reclami IP di terzi, il Licenziante (non Apple) è l'unico responsabile della difesa.</p>
      <h3 class="text-base font-medium mt-3">13.7 Conformità Legale</h3>
      <p>L'Utente dichiara di non risiedere in paesi soggetti a embargo USA e di non essere incluso in liste governative USA di soggetti proibiti (SDN List).</p>
      <h3 class="text-base font-medium mt-3">13.8 Sviluppatore</h3>
      <p>E.T. – Eterny Twin — <a href="mailto:info@mailcripty.com" class="text-primary hover:underline">info@mailcripty.com</a> — <a href="https://gemellodigitale.io" class="text-primary hover:underline">gemellodigitale.io</a>. Indirizzo postale completo su richiesta.</p>
      <h3 class="text-base font-medium mt-3">13.9 Termini di Terze Parti</h3>
      <p>L'Utente si impegna a rispettare i termini di terze parti applicabili (es. operatore mobile, piani dati).</p>
      <h3 class="text-base font-medium mt-3">13.10 Beneficiario Terzo</h3>
      <p>Apple Inc. e le sue controllate sono <strong>beneficiari terzi</strong> del presente EULA e avranno diritto di farlo valere nei confronti dell'Utente.</p>
      <h3 class="text-base font-medium mt-3">13.11 Abbonamenti via Apple ID</h3>
      <p>Sui dispositivi Apple, rinnovo, modifica e cancellazione degli abbonamenti avvengono dalle Impostazioni dell'Apple ID. Rimborsi soggetti alle policy Apple Media Services.</p>`,
    },
  ],
};

const en: EulaContent = {
  pageTitle: "EULA – End-User License Agreement",
  subtitle: "End-User License Agreement",
  lastUpdated: "Last updated: December 4, 2026",
  backHome: "← Back to Home",
  fallbackNotice: "Official version: English. This translation is provided for convenience only — in case of discrepancy, the Italian or English version shall prevail.",
  footer: "© 2026 E.T. (Eterny Twin) — All rights reserved",
  sections: [
    {
      title: "1. Definitions",
      body: `<ul class="list-disc list-inside space-y-2 ml-4">
        <li><strong>"Application"</strong> or <strong>"Service"</strong>: the Gemello AGI platform, accessible via web and mobile app</li>
        <li><strong>"Licensor"</strong>: E.T. – Eterny Twin, owner and developer of the Application</li>
        <li><strong>"User"</strong> or <strong>"Licensee"</strong>: any natural person accessing and using the Application</li>
        <li><strong>"User Content"</strong>: any material uploaded, created or generated by the User through the Application</li>
      </ul>`,
    },
    {
      title: "2. License Grant",
      body: `<p>The Licensor grants the User a <strong>non-exclusive, non-transferable, revocable and limited</strong> license to use the Application under this agreement. The license is personal and cannot be sublicensed, sold or assigned to third parties.</p>`,
    },
    {
      title: "3. Use Restrictions",
      body: `<p>The User shall NOT:</p>
      <ul class="list-disc list-inside space-y-2 ml-4">
        <li>Copy, modify, decompile, disassemble or attempt to extract the source code</li>
        <li>Use the Application for illegal, fraudulent purposes or in violation of third party rights</li>
        <li>Assign, sublicense or transfer the license to third parties</li>
        <li>Use bots, scrapers or automated tools</li>
        <li>Attempt to circumvent security measures or access other users' accounts</li>
        <li>Upload unlawful, defamatory, obscene content or content that infringes third party IP</li>
        <li>Clone voices other than your own or use synthetic content for impersonation, fraud or deception</li>
      </ul>`,
    },
    {
      title: "4. Intellectual Property",
      body: `<h3 class="text-lg font-medium mt-2">4.1 Licensor's Rights</h3>
      <p>The Application — including design, code, AI algorithms, trademarks, logos and documentation — is the exclusive property of the Licensor and is protected by Italian, European and international law. No property rights are transferred to the User.</p>
      <h3 class="text-lg font-medium mt-4">4.2 User's Rights over Content</h3>
      <p>The User retains <strong>full ownership</strong> of all User Content. The User grants the Licensor a limited technical license, strictly necessary for the provision of the Service (storage, processing, display).</p>`,
    },
    {
      title: "5. Subscription Plans",
      body: `<p>The Application offers various subscription plans (free and paid). Prices and conditions are detailed in the dedicated section and may be modified with 30 days' prior notice.</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Renewal is automatic unless cancelled before expiration</li>
        <li>Refunds are available within 14 days of purchase (EU right of withdrawal)</li>
        <li>Cancellation does not entail immediate data loss (30-day grace period)</li>
      </ul>`,
    },
    {
      title: "6. Artificial Intelligence Features",
      body: `<p>In AI features the User interacts with an automated system, not a person. This information concerns transparency under Article 50 of Regulation (EU) 2024/1689 (AI Act); it is not certification of compliance and does not replace technical content marking.</p>
      <ul class="list-disc list-inside space-y-2 ml-4">
        <li>AI responses do not constitute professional advice (medical, legal, financial)</li>
        <li>Voice cloning requires explicit consent and may be used only for one's own voice</li>
        <li>AI models may produce inaccurate results; the Licensor does not warrant accuracy</li>
        <li>Telfy and the twin's voice play synthetic audio, including cloned voices; calls are simulated</li>
        <li>When sharing synthetic content, disclose its artificial nature and do not present it as authentic</li>
        <li>Avvocato AI and Dieta Smart provide general information, not professional advice, diagnoses or prescriptions; verify important information with a qualified professional</li>
        <li>Do not enter health or medical data. Voice samples are personal data; GDPR Article 9 applies if processed to uniquely identify a person</li>
      </ul>`,
    },
    {
      title: "7. Digital Legacy",
      body: `<p>The Application offers digital legacy management features. The User is solely responsible for the correct configuration of legacy settings. The Licensor is not liable for unauthorized access due to misconfiguration.</p>`,
    },
    {
      title: "8. Warranties and Limitation of Liability",
      body: `<p>The Application is provided <strong>"as is"</strong> and <strong>"as available"</strong>, without express or implied warranties of any kind.</p>
      <p>The Licensor shall not be liable for:</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Indirect, incidental, special or consequential damages</li>
        <li>Data loss due to force majeure</li>
        <li>Temporary service interruptions for maintenance</li>
        <li>Third party actions that violate system security</li>
      </ul>
      <p>The aggregate liability shall in no case exceed the amount paid by the User in the 12 months preceding the harmful event.</p>`,
    },
    {
      title: "9. Termination",
      body: `<ul class="list-disc list-inside space-y-2 ml-4">
        <li>The User may terminate this agreement at any time by deleting their account</li>
        <li>The Licensor may suspend or terminate the license in case of breach, with 15 days' notice when possible</li>
        <li>Upon termination, the User shall have 30 days to export their Content</li>
        <li>The IP, Limitation of Liability and Governing Law sections survive termination</li>
      </ul>`,
    },
    {
      title: "10. Governing Law and Jurisdiction",
      body: `<p>This agreement is governed by Italian law and EU law. The court of the consumer's place of residence shall have jurisdiction (Italian Consumer Code, Legislative Decree 206/2005); for non-consumer users, the Licensor's competent court applies.</p>`,
    },
    {
      title: "11. Alternative Dispute Resolution",
      body: `<p>Pursuant to Regulation (EU) No. 524/2013, the consumer User may use the EU ODR platform: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">ec.europa.eu/consumers/odr</a>.</p>`,
    },
    {
      title: "12. Contact",
      body: `<p>For any questions regarding this EULA:</p>
      <ul class="list-disc list-inside space-y-1 ml-4">
        <li>Email: <a href="mailto:info@mailcripty.com" class="text-primary hover:underline">info@mailcripty.com</a></li>
        <li>Website: <a href="https://gemellodigitale.io" class="text-primary hover:underline">gemellodigitale.io</a></li>
        <li>Address: E.T. – Eterny Twin, Italy (full postal address available upon request)</li>
      </ul>`,
    },
    {
      title: "13. Apple App Store Specific Terms",
      body: `<p class="text-xs italic">Applies only to users who download the Application via the Apple App Store.</p>
      <h3 class="text-base font-medium mt-3">13.1 Acknowledgement</h3>
      <p>This EULA is concluded solely between the User and the Licensor, not with Apple Inc. Apple is not responsible for the Application or its content.</p>
      <h3 class="text-base font-medium mt-3">13.2 Scope of License</h3>
      <p>Non-transferable license to use the Application on any Apple-branded device owned or controlled by the User, in accordance with the App Store Usage Rules, including Family Sharing.</p>
      <h3 class="text-base font-medium mt-3">13.3 Maintenance and Support</h3>
      <p>The Licensor is solely responsible. Apple has no obligation whatsoever to furnish any maintenance or support services.</p>
      <h3 class="text-base font-medium mt-3">13.4 Warranty</h3>
      <p>In the event of any failure to conform to any applicable warranty, the User may notify Apple, which may refund the purchase price. Apple has no other warranty obligation.</p>
      <h3 class="text-base font-medium mt-3">13.5 Product Claims</h3>
      <p>The Licensor (not Apple) is responsible for product liability, regulatory compliance, consumer protection and privacy claims.</p>
      <h3 class="text-base font-medium mt-3">13.6 Intellectual Property</h3>
      <p>In the event of a third party IP infringement claim, the Licensor (not Apple) is solely responsible for the defense.</p>
      <h3 class="text-base font-medium mt-3">13.7 Legal Compliance</h3>
      <p>The User represents not being located in any U.S. embargoed country and not being listed on any U.S. Government prohibited parties list (SDN List).</p>
      <h3 class="text-base font-medium mt-3">13.8 Developer</h3>
      <p>E.T. – Eterny Twin — <a href="mailto:info@mailcripty.com" class="text-primary hover:underline">info@mailcripty.com</a> — <a href="https://gemellodigitale.io" class="text-primary hover:underline">gemellodigitale.io</a>. Full postal address upon request.</p>
      <h3 class="text-base font-medium mt-3">13.9 Third Party Terms</h3>
      <p>The User must comply with applicable third party terms (e.g. wireless carrier, data plans).</p>
      <h3 class="text-base font-medium mt-3">13.10 Third Party Beneficiary</h3>
      <p>Apple Inc. and its subsidiaries are <strong>third party beneficiaries</strong> of this EULA and shall have the right to enforce it against the User.</p>
      <h3 class="text-base font-medium mt-3">13.11 Subscriptions via Apple ID</h3>
      <p>On Apple devices, subscription auto-renewal, changes and cancellation occur via Apple ID Settings. Refunds subject to Apple Media Services policies.</p>`,
    },
  ],
};

const contents: Record<EulaLocale, EulaContent> = { it, en };

/**
 * Resolve EULA content for a given language. Falls back to English (with notice)
 * for any non-Italian language.
 */
export function getEulaContent(langId: string): EulaContent {
  if (langId === 'it') return contents.it;
  return contents.en;
}
