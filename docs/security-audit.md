# Verifica tecnica di sicurezza e privacy

Ultimo aggiornamento: vedi cronologia del repository.

Questo documento riporta cosa è stato verificato realmente nel codice e nel backend,
per evitare affermazioni non dimostrabili nelle pagine legali.

## 1. Dipendenze esterne caricate a runtime

| Risorsa | Stato |
| --- | --- |
| `webtonative@1.1.3` | **Self-hosted** in `public/vendor/webtonative-1.1.3.min.js` (SHA-384 verificato al download). Nessun caricamento da unpkg.com a runtime. |
| `@ffmpeg/core@0.12.6` (`ffmpeg-core.js`, `ffmpeg-core.wasm`) | Scaricati con versione pinnata e **verifica SHA-256** prima dell'esecuzione (`src/hooks/useVideoConverter.ts`). Se l'hash non corrisponde, il caricamento viene interrotto. |
| OneSignal Web SDK | Caricato dall'SDK ufficiale, inizializzato solo in produzione e mai su domini di anteprima (`src/hooks/useOneSignal.ts`). |
| Modelli AI locali (WebLLM / transformers.js) | Scaricati on-demand, mai precacheati dal service worker. |

## 2. Intestazioni HTTP

Definite in `public/_headers` (applicate dall'hosting sulle risposte del sito):

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` + `frame-ancestors 'none'` nella CSP
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`: microfono, fotocamera, geolocalizzazione e pagamenti limitati a `self`; USB e sensori disabilitati
- `Cross-Origin-Opener-Policy: same-origin-allow-popups` (necessario per i popup OAuth)
- `Content-Security-Policy-Report-Only`: prima fase di osservazione. Include
  `'wasm-unsafe-eval'` (modelli AI locali), `worker-src 'self' blob:` (worker
  cucù, ticker, push), `frame-ancestors 'none'`, `object-src 'none'`.
  **Passaggio a CSP enforcing** dopo un periodo di monitoraggio senza violazioni.

## 3. Cifratura: cosa è vero

| Ambito | Realtà tecnica |
| --- | --- |
| Trasporto | HTTPS/TLS su tutte le chiamate (app, backend, edge function). |
| Backup `.gdtwin` e documenti riservati | AES-256-GCM con chiave derivata via PBKDF2-SHA256 (100.000 iterazioni) dalla passphrase dell'utente. La chiave non transita né viene conservata sul server: questi contenuti **non sono leggibili dal server**. |
| Memorie, chat, foto, video | Cifrati a riposo dal provider di archiviazione, ma le chiavi sono gestite dal provider: sono **tecnicamente leggibili dal server**. Per questo motivo nelle pagine legali non vengono più descritti come "end-to-end". |
| Passkey / WebAuthn | ECDSA P-256 (ES256); la chiave privata resta nel secure element del dispositivo. |

Terminologia adottata: "cifratura in transito" e "cifratura a riposo".
"End-to-end" viene usato **solo** per backup e documenti riservati protetti da
passphrase utente.

## 4. Isolamento dati (RLS)

- Tutte le tabelle applicative del backend hanno Row Level Security attiva con
  policy basate su `auth.uid()`.
- Le funzioni security-definer interne non sono eseguibili da `anon`/`authenticated`.
- Le policy incrociate (es. tag/categorie, token di accesso eredi) verificano che
  ogni riferimento appartenga all'utente autenticato.
- Le edge function amministrative richiedono un token Bearer valido; i job
  schedulati usano una chiave di servizio non esposta al client.

## 5. File privati

- I bucket dei contenuti utente sono privati: nessun accesso pubblico diretto.
- L'accesso avviene tramite URL firmati con scadenza 1 ora, rigenerati
  automaticamente lato client quando scadono.

## 6. Esportazione, cancellazione e recupero account

- Esportazione: backup `.gdtwin` cifrato + esportazione JSON dei contenuti.
- Cancellazione account: rimozione a cascata di dati e file collegati.
- Cestino (soft-delete): recupero entro 30 giorni, poi cancellazione definitiva
  tramite job schedulato.
- Recupero account: email di reset password; passkey e biometria come metodi
  aggiuntivi, mai come unico fattore di accesso.

## 7. Clonazione vocale

- Richiede consenso esplicito e separato prima di qualunque invio.
- I campioni vocali non vengono inviati ai fornitori di chat AI.
- Revoca del consenso: i campioni e il profilo vocale vengono eliminati.

## 8. Fornitori (destinatari dei dati)

| Fornitore | Dati | Finalità |
| --- | --- | --- |
| Lovable Cloud / Supabase | Account, contenuti, file, log | Hosting, autenticazione, archiviazione |
| Google Gemini / MiniMax (via Lovable AI Gateway) | Solo testo della richiesta e contesto necessario | Risposte AI, previo consenso revocabile |
| OneSignal | Token push, identificativo dispositivo, ID utente | Notifiche push |
| ElevenLabs | Campioni vocali | Sintesi vocale personalizzata, previo consenso |

## 9. Attività residue

- Promuovere la CSP da `Report-Only` a enforcing dopo il monitoraggio.
- Ripetere la verifica degli hash FFmpeg a ogni aggiornamento di versione.
