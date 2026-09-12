# Collegare la voce clonata all’account attuale

## Risultato verificato
- L’addestramento cloud è riuscito: esiste una voce pronta con identificativo ElevenLabs.
- La voce è però associata a un account diverso da quello aperto nella schermata “Parlo con Me”.
- L’account attuale non ha ancora una voce cloud collegata, quindi usa la voce standard.

## Intervento
1. Collegare la voce clonata già pronta anche all’account attuale, senza rimuoverla dall’account precedente.
2. Evitare duplicati se il collegamento viene eseguito più volte.
3. Correggere la selezione locale affinché, dopo una reinstallazione, venga caricato automaticamente il profilo vocale più recente.
4. Verificare che “Parlo con Me”, saluto e promemoria scelgano prima la voce clonata e usino quella standard solo se la voce personale non è disponibile.
5. Eseguire un test autenticato della generazione audio e controllare che il sistema confermi l’uso della voce clonata.

## Dettagli tecnici
- Il collegamento sarà registrato in `voice_samples` per l’account attuale, mantenendo `status = ready` e lo stesso identificativo vocale cloud.
- Il caricamento dei profili locali imposterà automaticamente l’ultimo profilo disponibile, eliminando il fallback inatteso dopo reinstallazione.
- Non verranno modificati altri dati personali o account.
