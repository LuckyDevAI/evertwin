import AppFooter from "@/components/AppFooter";
import LegalAcceptanceButtons from "@/components/LegalAcceptanceButtons";

const Eula = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <a href="/home" className="text-primary hover:underline text-sm mb-8 inline-block">← Torna alla Home</a>

        <h1 className="text-3xl font-bold mb-2">EULA – Contratto di Licenza d'Uso</h1>
        <p className="text-muted-foreground mb-2 text-sm">End-User License Agreement</p>
        <p className="text-muted-foreground mb-10 text-sm">Ultimo aggiornamento: 25 febbraio 2026</p>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">1. Definizioni</h2>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li><strong>"Applicazione"</strong> o <strong>"Servizio"</strong>: la piattaforma Gemello AI, accessibile via web e app mobile</li>
            <li><strong>"Licenziante"</strong>: E.T. – Eterny Twin, proprietario e sviluppatore dell'Applicazione</li>
            <li><strong>"Utente"</strong> o <strong>"Licenziatario"</strong>: qualsiasi persona fisica che accede e utilizza l'Applicazione</li>
            <li><strong>"Contenuti Utente"</strong>: qualsiasi materiale caricato, creato o generato dall'Utente tramite l'Applicazione</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">2. Concessione della Licenza</h2>
          <p className="text-muted-foreground leading-relaxed">
            Il Licenziante concede all'Utente una licenza <strong>non esclusiva, non trasferibile, revocabile e limitata</strong> per l'uso dell'Applicazione ai sensi del presente contratto. La licenza è personale e non può essere sublicenziata, venduta o ceduta a terzi.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">3. Restrizioni d'Uso</h2>
          <p className="text-muted-foreground leading-relaxed">L'Utente si impegna a NON:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li>Copiare, modificare, decompilare, disassemblare o tentare di estrarre il codice sorgente dell'Applicazione</li>
            <li>Utilizzare l'Applicazione per scopi illegali, fraudolenti o in violazione di diritti di terzi</li>
            <li>Cedere, sublicenziare o trasferire la propria licenza a terzi</li>
            <li>Utilizzare bot, scraper o strumenti automatizzati per accedere all'Applicazione</li>
            <li>Tentare di aggirare le misure di sicurezza o di accedere ad account di altri utenti</li>
            <li>Caricare contenuti illeciti, diffamatori, osceni o che violino la proprietà intellettuale di terzi</li>
            <li>Utilizzare le funzionalità di clonazione vocale per impersonare terze persone senza il loro consenso</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">4. Proprietà Intellettuale</h2>
          <h3 className="text-lg font-medium mt-6">4.1 Diritti del Licenziante</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'Applicazione, inclusi design, codice, algoritmi AI, marchi, loghi e documentazione, è di proprietà esclusiva del Licenziante ed è protetta dalle leggi italiane, europee e internazionali sulla proprietà intellettuale. Nessun diritto di proprietà viene trasferito all'Utente.
          </p>
          <h3 className="text-lg font-medium mt-6">4.2 Diritti dell'Utente sui Contenuti</h3>
          <p className="text-muted-foreground leading-relaxed">
            L'Utente mantiene la <strong>piena titolarità</strong> di tutti i Contenuti Utente caricati sull'Applicazione, incluse memorie, foto, video, registrazioni vocali e testi. L'Utente concede al Licenziante una licenza tecnica limitata, necessaria esclusivamente per l'erogazione del Servizio (archiviazione, elaborazione, visualizzazione).
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">5. Piani di Abbonamento</h2>
          <p className="text-muted-foreground leading-relaxed">
            L'Applicazione offre diversi piani di abbonamento (gratuito e a pagamento). I piani a pagamento includono funzionalità aggiuntive e maggiore capacità di archiviazione. I prezzi e le condizioni dei piani sono indicati nella sezione dedicata dell'Applicazione e possono essere modificati con preavviso di 30 giorni.
          </p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Il rinnovo è automatico salvo disdetta prima della scadenza</li>
            <li>Il rimborso è disponibile entro 14 giorni dall'acquisto (diritto di recesso UE)</li>
            <li>La cancellazione del piano non comporta la perdita immediata dei dati (periodo di grazia di 30 giorni)</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">6. Funzionalità di Intelligenza Artificiale</h2>
          <p className="text-muted-foreground leading-relaxed">
            L'Applicazione utilizza tecnologie di intelligenza artificiale per diverse funzionalità, tra cui il gemello digitale conversazionale e la clonazione vocale. L'Utente riconosce che:
          </p>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li>Le risposte generate dall'AI non costituiscono consulenza professionale (medica, legale, finanziaria)</li>
            <li>La clonazione vocale richiede il consenso esplicito dell'Utente e può essere utilizzata esclusivamente per la propria voce</li>
            <li>I modelli AI possono produrre risultati imprecisi o inappropriati; il Licenziante non ne garantisce l'accuratezza</li>
            <li>I campioni vocali sono trattati in conformità al GDPR come dati biometrici (Art. 9)</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">7. Eredità Digitale</h2>
          <p className="text-muted-foreground leading-relaxed">
            L'Applicazione offre funzionalità di gestione dell'eredità digitale. L'Utente può designare eredi digitali che potranno accedere a contenuti selezionati secondo le modalità configurate. L'Utente è l'unico responsabile della corretta configurazione delle impostazioni di eredità. Il Licenziante non è responsabile per accessi non autorizzati dovuti a configurazioni errate.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">8. Garanzie e Limitazione di Responsabilità</h2>
          <p className="text-muted-foreground leading-relaxed">
            L'Applicazione è fornita <strong>"così com'è"</strong> (as is) e <strong>"come disponibile"</strong> (as available), senza garanzie esplicite o implicite di alcun tipo, incluse garanzie di commerciabilità, idoneità per uno scopo particolare o non violazione.
          </p>
          <p className="text-muted-foreground leading-relaxed">Il Licenziante non sarà responsabile per:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Danni indiretti, incidentali, speciali o consequenziali</li>
            <li>Perdita di dati dovuta a cause di forza maggiore</li>
            <li>Interruzioni temporanee del Servizio per manutenzione</li>
            <li>Azioni di terzi che violino la sicurezza del sistema</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">
            La responsabilità complessiva del Licenziante non potrà in alcun caso superare l'importo pagato dall'Utente nei 12 mesi precedenti l'evento dannoso.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">9. Risoluzione</h2>
          <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
            <li>L'Utente può risolvere il presente contratto in qualsiasi momento cancellando il proprio account</li>
            <li>Il Licenziante può sospendere o terminare la licenza in caso di violazione del presente EULA, con preavviso di 15 giorni quando possibile</li>
            <li>In caso di risoluzione, l'Utente avrà 30 giorni per esportare i propri Contenuti Utente</li>
            <li>Le sezioni relative a Proprietà Intellettuale, Limitazione di Responsabilità e Legge Applicabile sopravvivono alla risoluzione</li>
          </ul>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">10. Legge Applicabile e Foro Competente</h2>
          <p className="text-muted-foreground leading-relaxed">
            Il presente contratto è regolato dalla legge italiana e dal diritto dell'Unione Europea. Per qualsiasi controversia derivante dal presente EULA sarà competente in via esclusiva il Foro del luogo di residenza del consumatore ai sensi del Codice del Consumo (D.Lgs. 206/2005), ovvero, per gli utenti non consumatori, il Foro di competenza del Licenziante.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">11. Risoluzione Alternativa delle Controversie</h2>
          <p className="text-muted-foreground leading-relaxed">
            Ai sensi del Regolamento (UE) n. 524/2013, l'Utente consumatore può ricorrere alla piattaforma ODR (Online Dispute Resolution) della Commissione Europea: <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">ec.europa.eu/consumers/odr</a>.
          </p>
        </section>

        <section className="mb-10 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">12. Contatti</h2>
          <p className="text-muted-foreground leading-relaxed">Per qualsiasi domanda relativa al presente EULA:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Email: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a></li>
            <li>Sito web: <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a></li>
            <li>Indirizzo: E.T. – Eterny Twin, Italia (indirizzo postale completo disponibile su richiesta a info@eternytwin.com)</li>
          </ul>
        </section>

        <section className="mb-8 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">13. Termini Specifici Apple App Store / Apple App Store Specific Terms</h2>
          <p className="text-xs text-muted-foreground italic">Applicabile solo agli utenti che scaricano l'Applicazione tramite Apple App Store. / Applies only to users who download the Application via the Apple App Store.</p>

          <h3 className="text-lg font-medium mt-4">13.1 Riconoscimento / Acknowledgement</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> Il presente EULA è stipulato esclusivamente tra l'Utente e il Licenziante (E.T. – Eterny Twin), e non con Apple Inc. Apple non è responsabile dell'Applicazione né dei suoi contenuti.<br/>
            <strong>EN:</strong> This EULA is concluded solely between the User and the Licensor (E.T. – Eterny Twin), and not with Apple Inc. Apple is not responsible for the Application or its content.
          </p>

          <h3 className="text-lg font-medium mt-4">13.2 Ambito della Licenza / Scope of License</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> La licenza è limitata a un uso non trasferibile dell'Applicazione su qualsiasi dispositivo Apple-branded di proprietà o controllato dall'Utente, in conformità alle Usage Rules definite nei Termini di Servizio dell'App Store, incluso il Family Sharing.<br/>
            <strong>EN:</strong> The license is limited to a non-transferable use of the Application on any Apple-branded device owned or controlled by the User, in accordance with the Usage Rules set forth in the Apple App Store Terms of Service, including Family Sharing.
          </p>

          <h3 className="text-lg font-medium mt-4">13.3 Manutenzione e Supporto / Maintenance and Support</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> Il Licenziante è l'unico responsabile della manutenzione e dell'assistenza all'Applicazione. Apple non ha alcun obbligo di fornire servizi di manutenzione o supporto.<br/>
            <strong>EN:</strong> The Licensor is solely responsible for any maintenance and support of the Application. Apple has no obligation whatsoever to furnish any maintenance or support services.
          </p>

          <h3 className="text-lg font-medium mt-4">13.4 Garanzia / Warranty</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> Il Licenziante è l'unico responsabile di eventuali garanzie sull'Applicazione, esplicite o implicite per legge, nei limiti non efficacemente esclusi. In caso di mancata conformità dell'Applicazione a qualsiasi garanzia applicabile, l'Utente può notificarlo ad Apple, che potrà rimborsare il prezzo d'acquisto; nella misura massima consentita dalla legge applicabile, Apple non avrà alcun altro obbligo di garanzia.<br/>
            <strong>EN:</strong> The Licensor is solely responsible for any product warranties, whether express or implied by law, to the extent not effectively disclaimed. In the event of any failure of the Application to conform to any applicable warranty, the User may notify Apple, and Apple may refund the purchase price; to the maximum extent permitted by applicable law, Apple will have no other warranty obligation.
          </p>

          <h3 className="text-lg font-medium mt-4">13.5 Reclami sul Prodotto / Product Claims</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> Il Licenziante, e non Apple, è responsabile per qualsiasi reclamo dell'Utente o di terze parti relativo all'Applicazione, incluse a titolo esemplificativo responsabilità da prodotto, mancata conformità a requisiti di legge o normative, reclami ai sensi della normativa a tutela dei consumatori e della privacy.<br/>
            <strong>EN:</strong> The Licensor, not Apple, is responsible for addressing any claims by the User or any third party relating to the Application, including (without limitation) product liability claims, claims that the Application fails to conform to any applicable legal or regulatory requirement, and claims arising under consumer protection or privacy legislation.
          </p>

          <h3 className="text-lg font-medium mt-4">13.6 Diritti di Proprietà Intellettuale / Intellectual Property Rights</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> In caso di reclamo di terzi secondo cui l'Applicazione o il suo utilizzo violi diritti di proprietà intellettuale, il Licenziante (non Apple) sarà l'unico responsabile dell'indagine, difesa, risoluzione e soddisfacimento del reclamo.<br/>
            <strong>EN:</strong> In the event of a third party claim that the Application or the User's use of it infringes intellectual property rights, the Licensor (not Apple) will be solely responsible for the investigation, defense, settlement and discharge of such claim.
          </p>

          <h3 className="text-lg font-medium mt-4">13.7 Conformità Legale / Legal Compliance</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> L'Utente dichiara e garantisce di: (i) non trovarsi in un Paese soggetto a embargo del Governo degli Stati Uniti o designato come Paese che supporta il terrorismo; (ii) non essere incluso in alcuna lista governativa USA di soggetti proibiti o sottoposti a restrizioni (es. SDN List).<br/>
            <strong>EN:</strong> The User represents and warrants that: (i) they are not located in a country subject to a U.S. Government embargo or designated as a "terrorist supporting" country; (ii) they are not listed on any U.S. Government list of prohibited or restricted parties (e.g. SDN List).
          </p>

          <h3 className="text-lg font-medium mt-4">13.8 Nome e Indirizzo dello Sviluppatore / Developer Name & Address</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT/EN:</strong> Per domande, reclami o richieste di supporto: E.T. – Eterny Twin — Email: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a> — Web: <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a>. Indirizzo postale completo disponibile su richiesta.
          </p>

          <h3 className="text-lg font-medium mt-4">13.9 Termini di Terze Parti / Third Party Terms of Agreement</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> L'Utente si impegna a rispettare i termini applicabili di eventuali accordi con terze parti (es. contratti con il proprio operatore di telefonia mobile o piani dati) durante l'uso dell'Applicazione.<br/>
            <strong>EN:</strong> The User must comply with applicable third party terms of agreement (e.g. wireless data service or carrier agreements) when using the Application.
          </p>

          <h3 className="text-lg font-medium mt-4">13.10 Beneficiario Terzo / Third Party Beneficiary</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> L'Utente riconosce e accetta che Apple Inc. e le sue controllate sono <strong>beneficiari terzi</strong> del presente EULA e che, una volta accettato l'EULA dall'Utente, Apple avrà diritto (e si considererà aver accettato il diritto) di far valere il presente EULA nei confronti dell'Utente in qualità di beneficiario terzo.<br/>
            <strong>EN:</strong> The User acknowledges and agrees that Apple Inc. and its subsidiaries are <strong>third party beneficiaries</strong> of this EULA, and that, upon the User's acceptance of this EULA, Apple will have the right (and will be deemed to have accepted the right) to enforce this EULA against the User as a third party beneficiary thereof.
          </p>

          <h3 className="text-lg font-medium mt-4">13.11 Abbonamenti via Apple ID / Subscriptions via Apple ID</h3>
          <p className="text-muted-foreground leading-relaxed">
            <strong>IT:</strong> Sui dispositivi Apple, gli abbonamenti sono gestiti tramite il proprio Apple ID. Rinnovo, modifica e cancellazione avvengono esclusivamente dalle Impostazioni dell'Apple ID. I rimborsi sono soggetti alle policy di Apple Media Services.<br/>
            <strong>EN:</strong> On Apple devices, subscriptions are managed through your Apple ID. Auto-renewal, changes and cancellation occur exclusively via your Apple ID Settings. Refunds are subject to the Apple Media Services policies.
          </p>
        </section>

        <LegalAcceptanceButtons documentKey="eula" documentLabel="EULA – Contratto di Licenza" />

        <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
          © 2025–2030 E.T. (Eterny Twin) — Tutti i diritti riservati
        </div>
      </div>
      <AppFooter />
    </div>
  );
};

export default Eula;
