# Roadmap Capacitor

## Voce gratuita per nuovi utenti
- [x] Conservare ElevenLabs ai dieci account confermati e bloccare nuove abilitazioni automatiche; account eliminato assente, dieci abilitazioni verificate in Cloud.
- [x] Mostrare Addestrami «In arrivo» ai nuovi e scelta gratuita gemello/gemella sincronizzata nell’account.
- [x] Verificare autorizzazioni e ripieghi: 41 test superati, inclusi SQL/RLS e blocchi dei provider; funzioni distribuite, revisione senza problemi gravi. Browser: account esistente reale e nuovo account simulato, scelta/ascolto simulato/riapertura/Telfy/chat verificati a 1280 e 390 px.
- [ ] Confermare ascolto reale gratuito su Android/iPhone dopo pubblicazione; richiede i dispositivi di Luca. Nessun clone né campione esistente cancellato.

## Prova vocale isolata ElevenLabs e Qwen3-TTS
- [x] Generare e verificare gli audio ElevenLabs con la voce personale, senza cambiare Telfy o la chat.
- [x] Ricevere e individuare il campione «CASA VECCHIA.m4a» per Qwen3-TTS.
- [ ] Provare Qwen3-TTS su Modal entro il tetto di 5 $, misurare i tempi e consegnare gli audio privati.
- [ ] Confronto di somiglianza e naturalezza: attende l’ascolto di Luca; nessuna adozione automatica.

## Autorizzazioni — preparazione senza pubblicazione
- [x] Riproporre la schermata revisionata e spiegare tutti i permessi richiesti, senza bloccare l'app; nuovo avvio nativo con autorizzazioni mancanti, senza riapertura continua durante l'uso.
- [x] Aggiungere impostazioni per permessi bloccati, riscontro delle richieste e verifica al ritorno; scorciatoia Capacitor e istruzioni manuali per browser/vecchi pacchetti.
- [x] Verificare regole e schermata: 9 controlli automatici, richiesta fotocamera rifiutata, istruzioni e chiusura/riapertura browser verificati con account autenticato. Nessuna pubblicazione o compilazione store oggi.
- [ ] Prova su Android/iPhone reali della nuova scorciatoia impostazioni: attende il futuro rilascio e i dispositivi di Luca.

## Monitoraggio: chat del gemello e codici eredi
- [x] Ripristinare «Parla con il tuo Gemello» eseguendo il controllo dell’abbonamento solo dopo l’autenticazione; funzione distribuita e caricamento conversazioni verificato con account reale di prova.
- [x] Ripristinare invio e utilizzo del codice erede: il titolare autorizza l’invio; il codice valido viene consumato e concede l’accesso all’account erede corretto. Sette controlli automatici superati, inclusi riuso e account non autorizzato.

## Addestrami
- [x] Sostituire il laboratorio VoiceSuite con la sola esperienza «Addestrami», mantenendo ID, icona, preferiti, recenti e utilizzi esistenti.
- [x] Mostrare la voce memorizzata nell’account, il riascolto del campione e il pulsante «Riaddestrami»; catalogo, 12 traduzioni e 183 controlli superati, schermata autenticata verificata sul formato telefono. Riascolto reale non eseguito perché l’account di anteprima non ha campioni.
- [x] Privacy: promesse sanitarie/end-to-end bonificate nei testi pubblici e statici; distinte cifratura locale, contenuti leggibili dal server e servizi esterni.
- [x] Privacy: aggiunti «Dove vivono i tuoi dati?» e tabella condivisa dei fornitori, incluse prove Modal/Fish Audio, senza promesse di residenza UE o conservazione non verificate.
- [x] Privacy: homepage, informative condivise e consenso verificati su computer/telefono in IT/EN nella versione pubblicabile; testi statici e compilazione verificati. In anteprima persiste un errore della scena 3D preesistente, non riprodotto nella versione pubblicabile.
- [x] Privacy: vecchi ingressi sanitari disattivati senza cancellare dati; collegamento autenticato verificato dopo la schermata iniziale. Test del blocco e consenso superati (3).
- [x] Monitoraggio Telfy: corretto l’annullamento di «Richiamami» dopo la seconda chiamata persa ad app chiusa; correzione verificata su Lovable Cloud e 34 test superati, inclusi annullamenti e assenza di duplicati. Ricezione reale sul telefono ancora da confermare nella prova già prevista.
- [x] Collegare la prova Modal a Telfy personale/admin con campione privato, quote e ripiego dispositivo; sintesi autenticata reale riuscita, 8,2 secondi di audio decodificato.
- [x] Contatore Modal nelle statistiche admin: 45 test superati, conteggio reale verificato (1 sintesi, 64 caratteri), accesso non admin respinto e aspetto verificato con dati simulati.
- [ ] Modal: ascolto in una chiamata Telfy sul telefono di Luca e apertura statistiche con account admin; richiede dispositivo e accesso admin (anteprima autenticata nell’account vocale non admin).
- [x] Avvisi locali: aggiornamento ogni 20 ore delle prossime 24 ore, apertura/ritorno e modifiche locali; notifiche server invariate; chiamata programmata, risposta e storico verificati con account di prova
- [ ] Avvisi locali: conferma su Android/iPhone reali dopo pubblicazione; richiede i dispositivi di Luca (il sistema può sospendere l’app; ad app chiusa restano le notifiche server)
- [x] AI Locale: conservare i download completi sul dispositivo e sincronizzare elenco e modello preferito nell’account, senza confondere altri dispositivi con download locali
- [x] AI Locale: 15 controlli su download, chiusura, riapertura, interruzioni e separazione account; salvataggio reale e cache completa simulata verificati nel browser su telefono/computer anche offline
- [ ] AI Locale: download e avvio GPU reali sul telefono di Luca (richiede dispositivo compatibile; il sistema può negare la protezione dello spazio o rimuovere i dati)
- [x] AI Locale: eliminata la doppia apertura del microfono e dichiarata l’autorizzazione audio Android; 4 controlli automatici e dettatura nella pagina verificati senza errori
- [ ] AI Locale: prova del microfono reale sul telefono Android di Luca dopo una nuova build (richiede pubblicazione e dispositivo; voce e modello simulati nella verifica browser)
- [x] Chat F.A.Q.: interfaccia, suggerimenti, consenso e modulo assistenza tradotti in tutte le lingue; lingua esplicita alle risposte ed errori localizzati; 31 controlli e domanda reale in francese verificati
- [x] Trasparenza AI Gemello 3AI: EULA IT/EN, privacy, consenso esplicito e diciture chat/voce aggiornati; 18 test superati, consenso e chat autenticati e pagine legali verificati su telefono/computer
- [ ] Trasparenza AI: pubblicazione e valutazione legale/tecnica della marcatura dei contenuti (gli avvisi non certificano la conformità completa)
- [ ] Trasparenza AI altri progetti: verifica e applicazione nelle rispettive chat di progetto (questo intervento riguarda Gemello 3AI)
- [x] Ricerca funzioni: microfono con apertura diretta, esempio «Apri cruciverba» e catalogo subito visibile senza duplicati; 157 test superati e apertura autenticata verificata con voce simulata su telefono/computer
- [ ] Ricerca vocale: prova con voce reale nell’app Android/iPhone (richiede dispositivi reali; riconoscimento disponibile solo se supportato dal dispositivo)
- [ ] Aggiornamento Android: verificare l’ultima schermata pubblicata a ogni avvio completo, senza ricariche durante l’uso né perdita dell’accesso
- [ ] Aggiornamento Android: prove su versioni diverse nello stesso giorno, ritorno Google, memoria offline e protezione da ricariche ripetute
- [x] Uniformare logo, icona browser e avvio sul sito, nelle web app e su desktop all'immagine dorata scelta da Luca
- [x] Preparare icone Android/iPhone e file pronti per Google Play e Apple, senza modificare versioni, identità o firme
- [x] Verificare le icone con account autenticato su computer/telefono, i numerini e i file piattaforme; 29 controlli superati
- [ ] Rendere l'icona disponibile nelle versioni pubbliche (richiede pubblicazione sito, caricamento scheda Google Play e nuove versioni native/desktop; non avviati senza autorizzazione)
- [x] Preparare OpenRouter come voce alternativa facoltativa per Telfy, con prova d’ascolto, preferenza per account ed ElevenLabs preservato
- [x] Collegare OpenRouter tramite scheda sicura; 23 controlli automatici superati e pagina autenticata verificata
- [ ] Verificare sintesi reale e chiamata Telfy con OpenRouter (richiesta audio rifiutata con 401 anche dopo nuovo collegamento; attende chiave autorizzata alla sintesi, nessun ulteriore tentativo automatico)
- [x] Monitoraggio: corretto il blocco passkey del proxy nativo; disponibilità, registrazione e accesso verificati senza chiamare il metodo then su iOS/Android simulati
- [x] Monitoraggio: scanner Spesa Smart stabile sopra il prodotto, spazio scansione 30/70; scansioni reali consecutive e rilettura cronologia verificate con account autenticato su telefono, computer e finestra utente
- [x] Spesa Smart: ricerca per nome o marca con apertura delle schede prodotto
- [x] Spesa Smart: archivio prodotti consultabile senza internet, separato per account
- [x] Spesa Smart: preferenze alimentari sincronizzate e avvisi basati sui dati disponibili
- [x] Spesa Smart: 32 controlli superati; ricerca reale, riapertura offline e sincronizzazione preferenze verificati con account autenticato e formati desktop/telefono
- [x] Chiarire quale connettore scegliere per VoiceStudio: nessuna voce del menu Lovable collega la sintesi alle chiamate dell’app
- [ ] Collegare VoiceStudio alla voce del gemello per Telfy e promemoria (attende «CREA» e verifica di VoiceStudio installato con voce personale sul PC di Luca; il servizio vocale mobile documentato si arresta quando VoiceStudio passa in secondo piano)
- [x] Integrare il modello Piper personale ricevuto, protetto per l’account, con cache offline e prova di sintesi reale nel browser
- [ ] Verificare la voce Piper personale su iPhone reale (richiede pubblicazione e telefono di Luca)
- [x] Accesso Apple: ritorno completato su ogni pagina prima delle vecchie sessioni; 16 test superati e Home/profilo autenticati verificati su desktop e formato iPhone, inclusa riapertura
- [ ] Accesso Apple: conferma Face ID nell’app TestFlight dopo pubblicazione (richiede iPhone di Luca)
- [x] Battute: raccolta del 6 novembre filtrata e deduplicata; 3 nuove freddure globali (totale 581), 37 controlli e rilettura dall’archivio autenticato
- [x] Correggere il falso «Biometria / passkey non disponibile»: controllo iOS con una sola ripetizione, errori riprovabili e nessuna attivazione dichiarata senza conferma
- [x] Verificare disponibilità, consenso e registrazione con test e profilo autenticato nel browser, inclusa rilettura dopo riapertura
- [x] Biometria: attivazione da Profilo e Impostazioni e proposta facoltativa dopo il primo accesso, solo se non già attiva
- [x] Biometria: 34 controlli automatici, registrazione verificata dal server nell’account autenticato, rilettura dopo riapertura e proposta su computer/iPhone/finestra utente
- [ ] Biometria: prova Face ID su iPhone reale (richiede pubblicazione dell’aggiornamento e prova di Luca)
- [x] Riconoscimento app Capacitor, vibrazione, barra di stato, avvio, tasto indietro Android
- [x] Sessione salvata 30 giorni (sicura)
- [x] Passkey / impronta (da provare sul telefono dopo la pubblicazione)
- [x] Acquisti in-app Google Play (da provare sul telefono)
- [x] Notifiche push OneSignal + Telfy (da provare sul telefono)
- [x] Link esterni (da provare sul telefono)
- [ ] iPhone
  - [x] File Apple per passkey e collegamenti al sito (11 controlli superati)
  - [x] Pubblicazione e verifica del file Apple sul dominio (HTTP 200 e JSON verificati)
  - [x] Preparazione progetto iOS e automazione manuale GitHub Actions
  - [x] Prima compilazione simulatore sul Mac GitHub riuscita
    - [x] Correzione della copia concorrente OneSignal (8 test di regressione + 22 controlli identità/firma superati)
    - [x] Correzione della definizione STOREKIT_26_5 del plugin acquisti (8 test dedicati superati; acquisti standard e notifiche preservati)
    - [x] Nuovo test su GitHub dopo le correzioni riuscito
  - [x] Compilazione firmata e invio TestFlight 10.20.0 (1020), workflow #9 riuscito e build disponibile per test interni
  - [x] Prima prova su iPhone con TestFlight e accesso Apple effettuato da Luca
  - [ ] Prova Face ID dopo la correzione del controllo disponibilità (attende pubblicazione e telefono di Luca)

## Correzioni linguistiche sito
- [x] Correggere copyright e anglicismi italiani mantenendo LifeTime
- [x] Dare priorità alla lingua nell’indirizzo e tradurre FAQ e schermata di errore in inglese
- [x] Verificare pagine e FAQ da telefono e computer: 7 test superati, nessun errore nelle pagine aperte; pubblicazione successiva a cura di Luca

## Collegamento voce personale ElevenLabs
- [x] Chiarire l’origine dell’indirizzo mostrato nella richiesta di accesso: profilo omonimo presente nell’app, diverso dall’account dell’anteprima; nessun accesso eseguito né dato modificato
- [x] Collegare MIA VOCE VASCO a Telfy e Parla con me stesso nell’account Gmail confermato da Luca; campione completo conservato privatamente, vecchia voce e altri account invariati
- [x] Verificare campione nella schermata Voce e sintesi autenticata dei due contesti: Voice ID personale confermato, audio decodificato e riproduzione avviata per entrambe le frasi
- [ ] Confermare ascolto e chiamata programmata Telfy sul telefono di Luca (richiede prova sul dispositivo; il collegamento vocale non modifica la consegna delle notifiche)

## Catalogo senza Argento e prova 7 giorni
- [x] Rimuovere Argento dalle nuove offerte preservando acquisti e ripristini precedenti
- [x] Portare a 7 giorni la prova dei nuovi account e aggiornare informative piani senza promettere offerte store non confermate
- [x] Verificare catalogo e prova: 30 test superati, scadenza verificata sul servizio e pagine autenticate/publiche controllate su computer/telefono
- [ ] Attivare offerte gratuite di 7 giorni in Apple/Google e provarle su dispositivo (richiede accesso alle console e store reali); LifeTime non supporta addebito differito automatico

- [x] Telfy: dieci squilli in 30 secondi per tutte le chiamate, una riprova automatica dopo dieci minuti e notifica finale «Richiamami»; regole sul dispositivo e sul server allineate, chiamata di prova programmata.
- [ ] Telfy: conferma di Luca sulla chiamata di prova e sull’ascolto dei dieci squilli; la prima notifica di prova non è stata recapitata perché il servizio non riconosce destinatari attivi. Verificare anche «Richiamami» su Android/iPhone reali dopo pubblicazione, registrazione del dispositivo e autorizzazione notifiche.

## Date e origine abbonamenti admin
- [x] Registrare origine e data dell’intervento admin, preservando date e acquisti storici
- [x] Mostrare inizio, pagamento verificato e azione admin; estendere modifica date
- [x] Verificare autorizzazioni, aggiornamenti acquisto e schermata con dati di prova: 29 test superati, riepilogo admin reale e salvataggio simulato su computer/telefono; convalida acquisti aggiornata e distribuita
- [ ] Confermare i metadati con un nuovo acquisto/rinnovo Apple o Google reale (richiede store e dispositivo; nessun pagamento eseguito nei controlli)

## Rimozione Argento ovunque
- [x] Rimuovere Argento da cataloghi admin, impostazioni, diciture pubbliche e download promozionali, conservando compatibilità storica
- [x] Verificare schermate, download e acquisti precedenti: 20 test superati, offerte pubbliche verificate, catalogo admin e download verificati con dati simulati; nessun privilegio né acquisto reale modificato

## Sicurezza delle dipendenze
- [x] Gemello AGI: aggiornamenti mirati applicati; avvisi applicativi ridotti da 134 a 29. Restano 25 segnalazioni nella libreria vocale locale Kokoro e 4 negli strumenti PWA per cui non esiste ancora una versione compatibile con la correzione; nessuna versione forzata. 684 test superati, compilazione e pagine Home/Accesso/Esplora verificate.
- [ ] Altri 27 progetti accessibili: ripetere scansione e correzioni dentro ciascun progetto; gli snapshot disponibili qui sono in sola lettura e le impostazioni GitHub sono separate per repository.

## Globe Alert
- [x] Monitor vicino a me, raggi 10/50/300 km e controlli 60/10/3 minuti: città, salvataggio account e riapertura verificati nel browser; dati mancanti grigi.
- [x] Avvisi Telfy gialli/rossi da GDACS con deduplicazione per evento e livello; 13 controlli superati, attività condivisa ogni 3 minuti e feed reale verificati. Il testo rimanda alle istruzioni ufficiali senza inventare consigli.
- [ ] Copertura locale tsunami/meteo: fonti dedicate ancora da integrare; categorie grigie, non dichiarate operative.
- [ ] Ricezione e ascolto su telefono reale: richiede dispositivo di Luca.

## Telfy — ritorno a ElevenLabs
- [x] Telfy collegata alla voce clonata dell’account con Turbo v2.5; funzione distribuita, chat personale e notifiche invariate.
- [x] 14 test superati: scelta voce, isolamento account, ripiego dispositivo senza altri addebiti; sintesi reale ElevenLabs riuscita con MIA VOCE VASCO e Turbo v2.5 (HTTP 200, 26.374 byte audio).
- [ ] Confermare ascolto nella chiamata Telfy sul telefono di Luca; il controllo della funzione con la sessione anteprima è respinto (token non valido). Nessuna compilazione store avviata.

## Dieci funzioni di organizzazione personale
- [x] Creare dieci archivi privati, controlli di accesso e collegamento ai promemoria; riattivazione degli avvisi solo alla modifica della scadenza, non delle note.
- [x] Realizzare le dieci schermate con modifica/eliminazione, menu → spesa e checklist riutilizzabili; paginazione corretta e spunte immediate.
- [x] Integrare ricerca, preferiti, catalogo FAQ (53 funzioni), interfacce IT/EN e nomi nelle lingue esistenti; FAQ distribuita e informativa mappe aggiornata.
- [x] Verificare calcoli, accesso privato, salvataggi e schermate desktop/telefono: 52 test superati e tutte le dieci funzioni create/modificate/riaperte/eliminate realmente in anteprima; ricerca e trasferimento menu senza doppioni verificati. Revisione indipendente: due problemi corretti e coperti da test.
- [ ] Opzionale: risultati sportivi in diretta e cataloghi cinema/libri automatici; richiedono richiesta esplicita e fornitore autorizzato. Le funzioni approvate usano inserimento manuale.

- [ ] Nuove funzioni: ascolto degli avvisi su Android/iPhone reali dopo il rilascio; attende i dispositivi di Luca. Nessuna compilazione o distribuzione store avviata.

## Versione 30.10.10 e fotocamera Spesa Smart
- [x] Allineare footer e valori predefiniti Android/iPhone a 30.10.10, senza pubblicare.
- [x] Correggere richiesta fotocamera, impostazioni ed errori di compatibilità: 12 test superati, compilazione senza errori. Verifica visiva non eseguibile: Chromium del sandbox non disponibile.
- [ ] Verificare sul POCO reale dopo il futuro pacchetto; richiede dispositivo e autorizzazione al rilascio.

## Supermemory personale v5
- [x] Collegamento solo con chiave personale cifrata, senza riserva condivisa
- [x] Migrare salvataggio, ricerca ed eliminazione; preservare isolamento e fallimenti parziali
- [x] Copia volontaria dei pensieri, senza doppioni, guida IT/EN e link ufficiali social
- [x] Controlli automatici, browser e distribuzione delle funzioni: 185 test passati, blocchi senza chiave e rifiuto chiave falsa verificati dal vivo, IT/EN e Home controllati; copia/ricerca/eliminazione/scollegamento provati con risposte simulate. Revisione indipendente completata, rimozione chiave corretta e verificata in SQL isolato.
- [ ] Invio, ricerca ed eliminazione reali su Supermemory: attende una chiave personale valida collegata dall’utente in TeraMemory; la chiave condivisa salvata è rifiutata e non viene usata.

## Personale e Sveglie
- [x] Raggruppare i dieci strumenti in Personale con l’icona allegata, preservando archivi e collegamenti.
- [x] Inserire Timer e Cronometro dentro Sveglie, anche sul web, senza cambiare gli avvisi.
- [x] Verificare catalogo, preferiti, apertura e formato telefono: 35 test superati, Personale/biblioteca/Sveglie/Timer/Cronometro aperti nel browser autenticato, riapertura e sessione cronometro conservate; nessuno scorrimento orizzontale a 390 px. Nessuna prova su dispositivo nativo reale.

## Disposizione Personale e Ristoranti
- [x] Disporre gli strumenti in due colonne con il testo sotto le icone.
- [x] Creare e verificare l’archivio privato Ristoranti, conservando dati e collegamenti precedenti del conto alla rovescia: 53 test passati, salvataggio/modifica/riapertura/eliminazione reali e due colonne a 393 px verificati; revisione senza problemi gravi.
