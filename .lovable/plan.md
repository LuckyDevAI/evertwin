# Layer ASR VibeVoice (client) — integrazione pronta all'uso

Hai caricato tre versioni dello stesso client ASR (hook essenziale, service class, hook robusto con reconnect + coda offline). La proposta è portare in progetto **una sola versione unificata** — la v3 come base, con il pattern "service fuori da React" della v2 — tipizzata in TypeScript e con endpoint configurabile, così quando l'host VibeASR.cpp sarà attivo basterà inserire l'URL.

Nota tecnica: l'app oggi usa `useSpeechRecognition` (Web Speech API) in `STTAgent`, più `useAudioRecorder` per il batch. Questo nuovo layer non sostituisce nulla: si aggiunge come backend alternativo, disattivo finché l'URL non è configurato.

## Cosa viene creato

1. **Service ASR standalone** (`src/lib/asr/vibeVoiceASRService.ts`)
   - Classe `EventTarget` (pattern v2) con eventi `status`, `partial`, `final`, `error`.
   - Streaming WebSocket con PCM16 mono 16 kHz, riconnessione automatica con backoff esponenziale (max 10s).
   - Batch REST con coda offline in IndexedDB e svuotamento automatico all'evento `online`.
   - Hook per il bridge nativo WebToNative (haptic sul risultato finale).

2. **Hook React** (`src/hooks/useVibeVoiceASR.ts`)
   - Wrapper sul service con reducer/state machine: `idle | connecting | streaming | transcribing | error`, `partialTranscript`, `transcript`, `error`.
   - API: `startStreaming`, `stopStreaming`, `transcribeFile`, `isConfigured`.

3. **Configurazione endpoint** (`src/lib/asr/config.ts`)
   - URL letti da impostazione salvata (nessun URL hardcoded `TUO-BACKEND`).
   - Se non configurato, `isConfigured = false` e l'hook non tenta connessioni: nessun errore in console, nessun impatto sull'app attuale.

4. **Nessun cambio di UI in questa fase** — il layer resta disponibile ma non collegato. Se vuoi, in un secondo passaggio lo agganciamo a `STTAgent` come sorgente selezionabile.

## Correzioni rispetto al codice caricato

- **Bug backoff**: nella v3 `connectWS` dipende da `state.reconnectAttempt`, quindi la closure in `onclose` usa un valore stale e il delay non cresce. Passo il contatore a una `ref`.
- **`transcribeFile` senza return**: nel ramo offline non restituisce nulla e non segnala al chiamante; aggiungo esito esplicito `{ queued: true }`.
- **Cleanup mancante**: `useEffect` di unmount che chiude WS, processor, AudioContext e traccia microfono (evita microfono acceso dopo la navigazione).
- **`ScriptProcessorNode`**: mantenuto (universale in WebView) ma con `AudioWorklet` usato quando disponibile, e nodo collegato a un gain muto invece che direttamente a `destination` (evita eco/feedback).
- **JSON parsing non protetto**: `JSON.parse` in `onmessage` avvolto in try/catch.
- **Coda offline**: connessioni IndexedDB chiuse, e blob salvati con MIME reale invece di forzare `audio.webm`.
- **Tipi**: tutto in TypeScript, niente `.jsx`.

## Fuori scope

Il backend (wrapper Node/Python su VibeASR.cpp) resta da ospitare esternamente: Lovable Cloud usa Edge Functions Deno, che non possono eseguire binari nativi né tenere processi/WebSocket persistenti.
