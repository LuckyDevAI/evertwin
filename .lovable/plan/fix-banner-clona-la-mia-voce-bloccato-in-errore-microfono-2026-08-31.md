# Fix banner "Clona la mia voce" bloccato in ERRORE microfono

## Problema
In `/home` il banner mostra in permanenza lo stato ERRORE con "Microfono non accessibile…", anche quando l'utente non ha avviato nulla. Lo stato di errore viene salvato nelle preferenze cloud e il banner lo ripulisce solo se il permesso risulta esattamente `granted`. Su desktop web, dopo un rifiuto o un reset, il permesso torna `prompt` (o `unknown` se l'API Permissions non risponde per il microfono): l'errore resta salvato e il banner lo ripropone a ogni apertura, su ogni dispositivo.

## Cosa cambia

1. **L'errore microfono non è più uno stato persistente**
   - Gli errori di permesso microfono non vengono più salvati nelle preferenze cloud: restano solo locali alla sessione in cui accadono (dentro la pagina Clone, dove l'utente ha effettivamente cliccato).
   - Gli errori reali di elaborazione del clone (upload, generazione) continuano a essere salvati come oggi.

2. **Auto-pulizia più robusta all'avvio**
   - All'apertura, se lo stato salvato è un errore microfono e il permesso NON è `denied` (quindi `granted`, `prompt` o `unknown`), lo stato viene riportato a "non iniziato".

3. **Banner in stato neutro**
   - Con permesso microfono non concesso il banner mostra l'invito normale ("Clona la mia voce") con il pulsante "Sblocca microfono", senza badge rosso ERRORE.
   - Il badge ERRORE resta solo per errori veri del processo di clonazione.
   - Dopo "Sblocca microfono" riuscito, il banner torna subito allo stato invito; se l'utente nega di nuovo, compare un breve messaggio nella sessione corrente senza persistenza.

4. **Chiusura rispettata**
   - La X chiude il banner per la sessione; non verrà più riaperto da uno stato di errore microfono.

## Dettagli tecnici
- `src/lib/voiceCloneStatus.ts`: `saveVoiceCloneStatus` ignora/non persiste gli stage `error` con messaggio riconosciuto come errore permesso microfono (helper condiviso con `microphonePermission.ts`).
- `src/components/VoiceCloneBanner.tsx`: reset dello stato quando il permesso non è `denied`; separazione tra "errore microfono" (UI neutra + pulsante) ed "errore clone" (badge rosso); stato mic-error mantenuto in `useState` locale.
- `src/components/VoiceCloneAgent.tsx`: gli errori di getUserMedia aggiornano solo lo stato locale e mostrano `MicPermissionHelp`, senza scrivere sulle preferenze.
- Nessuna modifica al database.
