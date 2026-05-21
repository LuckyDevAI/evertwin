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

        <section className="mb-8 space-y-4">
          <h2 className="text-2xl font-semibold border-b border-border pb-2">12. Contatti</h2>
          <p className="text-muted-foreground leading-relaxed">Per qualsiasi domanda relativa al presente EULA:</p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
            <li>Email: <a href="mailto:info@eternytwin.com" className="text-primary hover:underline">info@eternytwin.com</a></li>
            <li>Sito web: <a href="https://gemellodigitale.io" className="text-primary hover:underline">gemellodigitale.io</a></li>
          </ul>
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
