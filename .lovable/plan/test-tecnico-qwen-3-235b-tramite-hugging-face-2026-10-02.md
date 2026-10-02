# Test tecnico Qwen 3 235B tramite Hugging Face

## Obiettivo
Verificare in modo isolato che il modello `Qwen/Qwen3-235B-A22B-Instruct-2507:novita` risponda correttamente tramite il router Hugging Face, senza modificare il gemello digitale o le funzioni AI già in uso.

## Intervento
- Aggiungere una funzione di prova lato server, protetta dall’accesso utente, che usa il segreto `HF_TOKEN` già configurato.
- Inviare una richiesta OpenAI-compatible al router Hugging Face con il modello e il formato indicati.
- Restituire soltanto risposta, modello e dati essenziali di utilizzo; nessuna chiave sarà esposta nel browser o nei registri.
- Gestire chiaramente accesso negato, credito insufficiente, limite richieste e indisponibilità del modello, senza tentativi automatici su altri modelli.
- Eseguire una chiamata reale di prova con la domanda sulla capitale della Francia e verificare il risultato.

## Limiti
- Nessun cambiamento alle chat, ad Avvocato AI, Agenda, FAQ o traduttori.
- Nessuna nuova schermata nell’app e nessun consumo automatico: il test parte solo quando viene richiesto manualmente.

## Dettagli tecnici
La prova sarà implementata come funzione server separata e autenticata. Userà `HF_TOKEN` esclusivamente lato server e il percorso `https://router.huggingface.co/v1/chat/completions`, mantenendo esattamente il modello richiesto.
