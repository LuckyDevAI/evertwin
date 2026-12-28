# Voce del gemello: tetto di spesa, confronto Flash e prova Qwen3-TTS

Nessuna modifica parte senza approvazione. Ogni fase si approva da sola.

## Situazione verificata

- **Consumo reale basso:** 16.045 caratteri a ottobre, 16.884 a novembre, 10.858 a dicembre (fino al 28). Il mese più alto vale circa 1,35 $ di listino.
- **Telfy usa già Turbo v2.5**, che costa come Flash. Resta su Multilingual v2 «Parla con me stesso», insieme a saluto e promemoria letti.
- **Il buco è confermato:** la funzione che fa parlare il gemello non controlla né piano né quota. Negli ultimi 30 giorni l'hanno usata 5 account che oggi non hanno un piano attivo (8.454 caratteri).
- **Altri tre punti da chiudere insieme**, altrimenti il tetto si aggira:
  1. La voce di riserva della chat controlla il piano ma non la quota: se la prima voce viene bloccata, può spendere lo stesso.
  2. Un vecchio percorso vocale, non più usato dall'app, accetta 5.000 caratteri per volta senza controllo del piano né registro.
  3. La clonazione della voce non controlla il piano, e ogni nuovo addestramento crea un'altra voce senza togliere la precedente.

## Ordine consigliato

Prima il tetto (protegge da subito), poi l'ascolto di Flash e Qwen3 insieme, in un'unica prova alla cieca.

### Fase 1. Tetto di spesa

Unità: 1 carattere Multilingual = 1 credito; 1 carattere Turbo/Flash = 0,5.

| Limite | Valore proposto | Motivo |
|---|---|---|
| Utente, 24 ore | 2.000 crediti | Ferma gli abusi in un giorno |
| Utente, mese | 5.000 crediti | Circa 5 minuti di chat o 10 di Telfy; massimo 0,40 $ al mese |
| Amministratore | 5.000 al giorno, 20.000 al mese | Il picco reale è 3.460 caratteri in 24 ore e 14.011 in un mese |
| Totale app, mese | 100.000 crediti | Massimo circa 8 $ di listino; sei volte il mese più alto |

Cosa vede l'utente:

- **Piano o prova scaduti:** «La tua voce personale è inclusa nel piano. Per ora ti leggo i messaggi con la voce del dispositivo», con il pulsante Piani.
- **Limite giornaliero:** «Per oggi hai usato tutta la voce personale. Continuo con la voce del dispositivo.»
- **Limite mensile:** come sopra, con la data in cui la voce torna.
- **Limite totale dell'app:** «La voce personale è in pausa. Continuo con la voce del dispositivo.»
- **Telfy** squilla e parla sempre, con la voce del dispositivo. Il testo resta leggibile e nessun altro servizio a pagamento viene chiamato.

L'avviso compare una volta per blocco, non a ogni frase. Nel pannello admin: crediti del mese, percentuale del tetto e avviso all'80%.

### Fase 2. Confronto d'ascolto Flash e Multilingual

- 8 frasi italiane: affettuosa, lunga, domanda, numeri e date, nomi propri, ironia, promemoria, testo inglese.
- Stessa voce clonata di Luca, stesse impostazioni. File con nomi anonimi e voto da 1 a 5 su somiglianza, naturalezza e pronuncia.
- Aggiungerei **v4 Turbo**, che ha lo stesso prezzo di Flash. Costo totale dell'audio: meno di 1 $.
- Si passa a Flash solo se il voto medio non è inferiore a Multilingual di oltre 0,5 e numeri e date sono corretti. Altrimenti resta tutto com'è.

### Fase 3. Prova Qwen3-TTS su Modal

- Servizio separato e spento per gli utenti; Telfy e chat non lo chiamano. Nessun peso F5-TTS.
- Modelli 1.7B e 0.6B, entrambi Apache 2.0, su una sola GPU L4. Stesse 8 frasi e stesso ascolto alla cieca della Fase 2.
- Misure: 10 avvii a freddo, 30 generazioni a caldo, costo reale letto dai consumi Modal, voto di Luca.
- Tetto della prova: 5 $. Alla fine il servizio viene spento.

| Criterio | Soglia per passare |
|---|---|
| Attesa a caldo, 200 caratteri | Massimo 3 secondi |
| Attesa a freddo | Massimo 8 secondi |
| Somiglianza (voto di Luca) | Almeno 4 su 5 e non oltre 0,5 sotto ElevenLabs |
| Costo per 1.000 caratteri, attese comprese | Inferiore a 0,04 $ |

Se manca un solo criterio, si resta su ElevenLabs. L'eventuale passaggio in produzione richiede un piano e un'approvazione a parte.

### Fase 4. Hetzner

Niente server fisso ora. Consiglio di decidere sulla **spesa**, non sul numero di utenti. Il canone di 214 € equivale a circa 2,9 milioni di caratteri Multilingual al mese:

- con 300-380 utenti servirebbero 7.500-9.500 caratteri a testa;
- oggi la media è 1.100-2.800, quindi il pareggio è più vicino a 1.400 utenti;
- con il tetto proposto, non può arrivare prima di circa 570 utenti.

Regola: riaprire il tema solo se ElevenLabs supera 230 $ al mese per tre mesi di fila.

## Stima dei crediti Lovable

Basata su lavori simili già fatti in questa chat (da 3,3 a 11,7 crediti l'uno). È una stima, non un preventivo.

| Fase | Crediti |
|---|---|
| 1. Tetto di spesa | 7-12 |
| 2. Ascolto | 2-4 |
| 3. Prova Qwen3-TTS | 8-15 |
| **Totale** | **17-31** |

Saldo attuale: 653,86 crediti. Costi esterni: meno di 1 $ ElevenLabs; fino a 5 $ Modal, coperti dai 30 $ mensili inclusi se non già consumati.

## Rischi

- **Il risparmio di Flash oggi è minimo:** meno di 1 $ al mese. Conta solo con molti più utenti, quindi non vale una voce peggiore.
- **Modal può costare di più:** una chiamata isolata paga anche avvio e attesa della GPU. Con l'attesa attuale di 5 minuti sono circa 0,07 $, contro circa 0,005 $ di una frase media su ElevenLabs. Va misurato con attesa ridotta.
- **Avvio lento:** la prova precedente su Modal ha impiegato 45 secondi. Qwen3 può fallire per lo stesso motivo.
- **Posti voce ElevenLabs:** 30 su Creator, 10 su Starter. Con più utenti questo limite può arrivare prima di quello dei caratteri.
- **Piano ElevenLabs non verificabile da qui:** la chiave attuale non può leggere saldo e piano. Il tetto totale va confrontato con il pannello ElevenLabs prima di attivarlo.
- **Privacy:** la prova invia a Modal un campione della voce di Luca. Per gli altri utenti servirebbero consenso e informativa aggiornata.
- **Chi ha il piano scaduto** sentirà la voce del dispositivo al posto di quella personale.

## Decisioni per Luca

1. Vanno bene 5.000 crediti al mese per utente e 100.000 in totale?
2. Chi non ha ancora addestrato la voce oggi sente una voce ElevenLabs standard, a pagamento. Consiglio la voce gratuita del dispositivo fino all'addestramento.
3. Autorizzi l'invio del tuo campione vocale a Modal per la prova?

## Dettagli tecnici

**Fase 1**
- Nuova migrazione: RPC `reserve_voice_credits` (solo `service_role`, lock transazionale) con limiti 24 ore, mese utente e mese totale. Scrive su `tts_usage` con provider `elevenlabs` e restituisce l'id della prenotazione, annullata se ElevenLabs risponde con errore. `reserve_tts_usage` non cambia.
- Modulo condiviso `_shared/voice-budget.ts` con pesi e limiti, usato da `speak-reminder` e `twin-tts`. Entrambi applicano `hasActiveSubscription` (402) e quota (429 con `reason` e `resets_at`). In caso di verifica non riuscita si blocca e si usa la voce del dispositivo.
- `qwen3`, azione `tts`: disattivata. `clone-voice`: controllo piano e massimo 3 addestramenti al mese per account.
- `src/lib/twinVoice.ts`: legge 402/429 e mostra il motivo. `ChatWithSelf.tsx`: dopo 402/429 salta `speakWithClone` e passa alla voce locale.
- `AdminElevenLabsUsage.tsx`: percentuale del tetto. Testi in tutte le lingue già presenti.
- Test: un caso per ogni limite (PGlite), piano scaduto, richieste contemporanee, nessuna chiamata a pagamento dopo un blocco.

**Fase 2**
- `eleven_multilingual_v2`, `eleven_flash_v2_5`, `eleven_v4_turbo` (identificativo da confermare). Script fuori dall'app, audio consegnati in privato.
- Se approvato, cambia solo il modello usato per il contesto diverso da `telfy`.

**Fase 3**
- App Modal distinta (`qwen3-tts-bench`), `max_containers=1`, `scaledown_window` 30 secondi, con e senza snapshot di memoria. L'app `openvoice` non viene toccata.
- Pesi `Qwen/Qwen3-TTS-12Hz-1.7B-Base` e `0.6B-Base`. La clonazione migliore richiede la trascrizione del campione, che oggi l'app non salva.

## Idee facoltative

- Eliminare da ElevenLabs la voce precedente dopo un nuovo addestramento riuscito, per liberare posti.
- Mostrare all'utente quanta voce personale gli resta nel mese.
- Se Qwen3 passa, accendere la GPU mentre Telfy squilla, per nascondere l'avvio a freddo.
