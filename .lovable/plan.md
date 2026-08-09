# ASR multi-backend con selettore (3 fasi)

Layer di trascrizione vocale unico per web e app native (WebToNative), con backend intercambiabili e selezione automatica + override manuale.

Premessa: il progetto non è React Native — è React/Vite in WebView. Niente `NativeModules`, niente suffissi `.native.ts` di Metro. La distinzione web/native si fa a runtime con l'hook `useIsNativeApp` già presente, e il "native engine" del codice inviato non è realizzabile: al suo posto ci sono i tre backend qui sotto.

## Architettura

```text
useASR()  ──▶  ASREngine (interfaccia comune)
                 ├── gateway   (Edge Function → Lovable AI STT)   [Fase 1]
                 ├── wasm      (Transformers.js ONNX on-device)   [Fase 2]
                 └── remote    (VibeASR.cpp REST + WebSocket)     [Fase 3]

selectEngine() = override manuale (impostazioni) ?? capability probe
```

File nuovi:
- `src/lib/asr/types.ts` — `ASRStatus`, `ASRResult`, `ASREngine`, `ASRBackendId`
- `src/lib/asr/engines/gatewayEngine.ts`, `wasmEngine.ts`, `remoteEngine.ts`
- `src/lib/asr/capabilities.ts` — probe e auto-selezione
- `src/lib/asr/registry.ts` — risoluzione backend + fallback a catena
- `src/hooks/useASR.ts` — hook condiviso (stato, start/stop, transcribeFile)
- `src/lib/asr/wav.ts` — cattura PCM Web Audio + encoder WAV 16 kHz mono

## Fase 1 — Scaffolding + backend gateway (attivo)

- Tipi e hook come sopra; un solo backend attivo: **gateway**, che invia il WAV a una Edge Function che chiama la trascrizione Lovable AI (`openai/gpt-4o-mini-transcribe`). Nessuna chiave lato client.
- Cattura audio via Web Audio + WAV completo (non frammenti `MediaRecorder`), come richiesto dalle linee guida STT: funziona anche su Safari/WebView iOS.
- Guardia su registrazioni vuote e messaggi d'errore leggibili.
- `wasm` e `remote` registrati ma disabilitati (`available: false`).
- Collegamento UI: nuovo selettore "Motore" in `STTAgent`, accanto a Web Speech API, che resta il default finché non si sceglie altro.

## Fase 2 — Backend WASM on-device (dietro feature flag)

- `@huggingface/transformers` con `device: 'wasm'`, modello ONNX quantizzato.
- **Capability probe** prima di dichiararlo disponibile: `getUserMedia` presente, WebAssembly, `crossOriginIsolated`/`SharedArrayBuffer` per i thread, `navigator.deviceMemory >= 4`, `navigator.onLine`.
- **Header COOP/COEP** (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`) aggiunti solo in dev via `vite.config.ts` e in produzione via `public/_headers`, **limitati alla rotta STT** per non rompere OAuth, iframe di preview e risorse esterne (badge store, immagini). Se l'isolamento non è attivo, il motore gira single-thread o resta indisponibile — mai crash.
- **Download modello solo su Wi-Fi**: controllo `navigator.connection.effectiveType`/`saveData`, conferma esplicita dell'utente, cache persistente (Cache API) e barra di avanzamento.
- **Smoke test iniziale con `onnx-community/whisper-tiny`** per validare tutta la pipeline; l'id modello resta configurabile, così si passa all'export ONNX di VibeVoice-ASR quando esiste davvero (oggi nessun artifact ONNX ufficiale verificato).
- Flag di attivazione salvato in `user_preferences` (sync cross-device, già in uso).

## Fase 3 — Client remoto VibeASR.cpp

- `remoteEngine`: `POST /transcribe` (batch) e `WS /stream` (PCM16 16 kHz → parziali), endpoint configurabile nelle impostazioni, nessun URL hardcoded.
- Riconnessione WS con backoff esponenziale via `ref` (evita il bug di closure stale), coda offline IndexedDB svuotata sull'evento `online`, JSON parsing protetto, cleanup completo su unmount (WS, processor, AudioContext, traccia microfono).
- Autenticazione con token passato da Edge Function proxy, così il segreto non finisce nel client.
- Indisponibile finché l'URL non è configurato: nessun errore in console.

## Selezione e fallback

Ordine automatico: `remote` (se configurato) → `wasm` (se il probe passa e il modello è in cache) → `gateway`. Override manuale nelle impostazioni STT con etichetta dello stato di ogni motore ("non configurato", "dispositivo non compatibile", "modello non scaricato"). Se `getUserMedia` manca nella WebView, tutti i motori di registrazione si disattivano e l'UI propone solo la trascrizione di un file, con messaggio esplicito.

## Fuori scope

Bridge nativo iOS/Android con llama.cpp/ONNX Runtime: incompatibile con WebToNative. L'host VibeASR.cpp resta esterno — le Edge Functions Deno non eseguono binari nativi né processi persistenti.
