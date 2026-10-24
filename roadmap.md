# Roadmap attiva

- [ ] **Verifica QA, avvisi silenziosi** — verificare e ripristinare l’avviso ordinario all’ora esatta quando Telfy non ne prevede uno, senza duplicati o modifiche alle preferenze.
- [ ] **Verifica QA, calendario oltre un mese** — separare gli eventi visibili dalla finestra di preparazione delle chiamate Telfy e verificare gli appuntamenti lontani.
- [x] **Telfy, impostazioni avvisi** — massimo tre avvisi totali per tipologia, menu ore/minuti e «Nessuno», 24 ore solo Calendario, predefiniti non invasivi, sincronizzazione account e annullamento degli invii superati. 111 test superati; salvataggio e rilettura dopo riapertura verificati nell’account a 393/360 px e desktop, nessun errore pagina. Vecchie chiamate future riprogrammate, storico conservato. Frontend non pubblicato; impostazioni Cloud applicate.
- [ ] **Telfy, consegna push al telefono** — invio legacy compatibile con WebToNative accettato HTTP 200 ma la prova account del 24 ottobre trova zero destinatari attivi anche con questo formato; il formato precedente non era una causa dimostrata. Blocco: verificare nell’iPhone permessi e associazione del dispositivo all’account OneSignal; prova cloud rimossa. Non dichiarare consegna riuscita.
- [x] **Telfy, avvisi dalle funzioni** — Agenda AI con data facoltativa, Mio Calendario con eventi a orario, Routine, Sveglie e Timer collegati al registro e ai tre preavvisi; lettura completa dopo risposta e avvisi tradizionali soppressi quando Telfy è attivo. 94 verifiche superate, comprese ricorrenze spostate, fusi separati per account e Timer dopo uscita/cambio account. Agenda e Timer provati nell’account, pausa/ripresa, testo e voce HTTP 200, prove rimosse. Calendario pubblico letto HTTP 200 e isolamento account verificato; nessun calendario personale collegato per prova completa. Frontend non pubblicato; push sui telefoni restano da provare.
- [x] **Telfy, tre preavvisi per evento** — chiamate separate a 24 ore, 2 ore e 10 minuti per ogni promemoria e battuta programmata, tre squilli e sezione «Perse». 51 controlli automatici superati; nell’account preavviso, chiamata persa e storico dopo riapertura verificati; evento di prova creato, tre orari esatti controllati, poi eliminato e annullato. Collegamento agli eventi a orario dei calendari esterni incluso nell’estensione sopra; push sul telefono e calendario personale ancora da provare.
- [x] **Telfy, catalogo e aggiornamento mensile** — 120 originali iniziali (40 per tipo) caricati; prova mensile completata con 30 aggiunte, 150 originali totali (50 per tipo), massimo 190 parole senza limite caratteri, nessun duplicato, aggiornamento ogni primo del mese alle 03:00 UTC attivo. 65 prove automatiche superate; testo, risposta e voce HTTP 200 verificati nell’account. Lotto di soli duplicati sospeso senza consumare il mese; stato e ripresa riservati agli amministratori. Fonti esterne ancora ferme per permessi; frontend non pubblicato, prove push hardware ancora aperte.
- [x] **Telfy, rinvii ripetuti** — secondo e successivi rinvii consentiti solo quando la chiamata torna dovuta, sempre di 20 minuti; timeout valido anche per chiamate programmate e rinviate. 30 prove automatiche superate; secondo rinvio HTTP 200 nell’account, schermata chiusa e nuovo orario salvato. Nessuna modifica alle versioni degli store; prova push su telefoni reali ancora separata.
- [x] **Apertura senza schermata bianca** — link statici nascosti prima del caricamento e icona iniziale corretta; verificati iPhone/Android e desktop con caricamento ritardato, accesso e chiamata dopo riapertura nell’account senza errori.
- [x] **Telfy, nuova puntualità** — controlli ogni 10 minuti (144 al giorno), preavviso programmato 10 minuti prima e chiamata all’ora dell’evento; coda privata con cancellazione e rinvii. Orari, cambio giorno e assenza di preavvisi tardivi verificati; job attivo e verifica dispatcher HTTP 200. Consegna push hardware ancora non verificabile.
- [x] **Telfy MVP** — archivio numerato iniziale di 21 battute dimostrative, una per giorno/account; giorni/orario, fuso e rinvio di 20 minuti; chiamata simulata con voce/testo, promemoria e OneSignal; icona 3D. Risposta, audio, rinvio e salvataggio dopo riapertura verificati con account reale a 393/412 px e desktop; 163 test iniziali e 5 nuove prove orari superati. Ultima ripetizione delle prove Cloud bloccata dal limite di 20 chiamate di prova/ora, non rimosso. Non pubblicata.
- [ ] **Telfy, raccolta esterna** — scelta insieme al catalogo originale; attende permessi di riuso delle quattro fonti e URL corretto di RidiLo; nessuno scraping avviato.
- [ ] **Telfy, prova su telefoni reali** — attende iPhone/Android collegati per verificare push ad app chiusa, vibrazione, suoneria e voce clonata; i controlli nel browser non verificano l’hardware.

- [x] **Accesso nella prima pagina** — passkey, Apple, Google dove già consentito ed email/password sotto il titolo; impaginazione verificata a 393 px e desktop, recupero password e abbonamento disponibili senza lasciare `/`, ritorno alla Home e riapertura verificati con account reale; 3 test sessione superati. Il foglio Apple nativo richiede ancora una prova su iPhone reale. Etichetta «oppure con email» in bianco grassetto su sfondo trasparente, con linea interrotta attorno al testo.

13. **Scritta oro** — «GEMELLO AI» a 46 px e le due righe sotto a 37 px sugli schermi grandi, corona cancellata, blocco spostato 50 px a sinistra, medaglione dorato a destra con sfondo trasparente; sempre traducibili, misure e sovrapposizioni verificate su telefono e schermo grande. ✅



12. **Età Sport** — due cifre 10–99 senza freccette; 4 test superati e salvataggio/recupero verificati nell’account dopo riapertura. ✅

11. **Attivazione Face ID** — corretto il callback iOS e serializzati i salvataggi; 4 test salvataggio/sblocco superati, build OK. Verifica hardware bloccata dalla mancanza di un iPhone collegato.

10. **Numerini notifiche** — icone interne, favicon, Badging API e desktop Electron; conteggi persistenti e azzeramento verificati con account reale. ✅ Badge nativi tramite OneSignal configurati; verifica su dispositivi iOS/Android e nuova build desktop ancora necessarie.

1. **Griglia "Recenti e Preferiti"** — 4 colonne × 2 righe (max 8 funzioni), titolo aggiornato e icone grandi in stile iPhone. ✅
2. **Sposta "Abbonamento" dentro "Profilo"** — scheda rimossa dalla navigazione, gestione piano ora nella schermata Profilo. ✅
3. **Icone Profilo a pieno riquadro** — Eredi, Lavora con noi, Lingua e Tema senza margini esterni, con squircle fino ai bordi. ✅
4. **World Alert multilingue** — prima la lingua scelta dal titolare, poi inglese, quindi le altre lingue. ✅
5. **Nuova icona Lingua** — globo rotondo con dieci bandierine, squircle pieno senza margini esterni. ✅
6. **Paginazione World Alert** — il pulsante pagina successiva resta disponibile quando arrivano tutti i 10 articoli previsti. ✅
7. **Interfaccia iOS Apple** — applicare alla sola app iOS la direzione Ultra Modern iOS Bento, con vetro scuro, Bebas Neue/Barlow, moduli dinamici e barra inferiore nativa. ✅
8. **Nuova icona app** — usare l'emblema scelto, completare la circonferenza superiore e preparare la versione iOS su sfondo nero. ✅
9. **Test tecnico Qwen 3 235B** — prova manuale e protetta tramite Hugging Face, senza cambiare le funzioni AI dell'app. ✅
