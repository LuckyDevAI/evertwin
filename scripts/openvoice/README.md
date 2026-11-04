# Aggiornare la voce su Modal

Lo script `modal_app.py` usa F5-TTS 1.1.7. La correzione del 4 novembre 2026
impedisce che due richieste usino contemporaneamente lo stesso modello e
pulisce i dati temporanei del modello anche dopo un errore. La trascrizione
automatica del campione vocale era già prevista e resta attiva.

## Windows / PowerShell

1. Scarica la versione aggiornata di `scripts/openvoice/modal_app.py` dal progetto
   e sostituisci la copia precedente sul tuo PC.
2. Apri PowerShell nella cartella principale del progetto ed esegui:

   ```powershell
   python -m modal deploy scripts/openvoice/modal_app.py
   ```

   Se hai scaricato solo lo script, apri PowerShell nella cartella che lo contiene
   ed esegui invece:

   ```powershell
   python -m modal deploy .\modal_app.py
   ```

3. Se Modal segnala che il token non è valido, esegui:

   ```powershell
   python -m modal setup
   ```

   Completa l'accesso con Chrome e il profilo GitHub che ti ha permesso di entrare
   nel workspace `luckydevai`, poi ripeti il comando di aggiornamento.
4. Attendi la conferma del completamento. L'app si chiama sempre `openvoice` e
   l'indirizzo del servizio non cambia; non modificare chiavi o indirizzi in Lovable.
5. Rispondi a una chiamata di prova Telfy. Controlla che l'audio sia udibile e che
   la richiesta `synthesize` risulti riuscita nei log Modal.

L'aggiornamento di questo file in Lovable non aggiorna da solo il servizio Modal.
Finché non viene eseguito il comando e non si ascolta una prova, la voce reale
non può essere dichiarata funzionante. Non incollare token o chiavi nella chat.

ElevenLabs rimane sospeso nell'app: questa correzione non riattiva il servizio
e non cambia l'abbonamento ElevenLabs. I pesi ufficiali F5-TTS restano soggetti
alla licenza CC-BY-NC-4.0, quindi questa prova non autorizza l'uso commerciale.

## Prove automatiche senza GPU

```powershell
python -m unittest discover -s src/test -p modalVoice_test.py -v
```

Le prove eseguono il metodo reale dello script con un modello simulato che
riproduce la cache di F5-TTS. Coprono il conflitto di dimensioni 774/876, la
pulizia dopo gli errori, la trascrizione automatica e i file audio temporanei;
non scaricano pesi, non inviano richieste a Modal e non consumano credito GPU.