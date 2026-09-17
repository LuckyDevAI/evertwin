# Note di Release — Gemello 3AI

## Compliance Google Play — scadenze 28 ottobre 2026

**Autorizzazioni dei contatti**: l'app non dichiara `READ_CONTACTS` e non accede alla rubrica.
`CallManager` e `WhatsAppManager` usano esclusivamente il **Contact Picker Android**
(`navigator.contacts.select`), che restituisce solo il contatto scelto dall'utente. Requisito già soddisfatto.

**Autorizzazioni di accesso alla posizione**: l'app non dichiara `ACCESS_FINE_LOCATION` e richiede
solo la **posizione approssimata**. Tutte le richieste passano dall'helper condiviso
`src/lib/geo.ts` (`getApproximatePosition`), che forza sempre `enableHighAccuracy: false` con cache
di 5 minuti. La richiesta di posizione nel flusso permessi di `VideoUploader` è stata rimossa
(la posizione non veniva utilizzata né salvata). Unico consumer attuale: `WeatherManager`, con
richiesta contestuale all'azione dell'utente.

---

## v1.0.2 — Build nativa richiesta (Android / iOS)

**Data:** 2026-09-17  
**Versione precedente:** 1.0.1 (Android versionCode 41)  
**Versione corrente:** **1.0.2** (Android versionCode 42) / nuova build iOS

### Cambiamenti principali

- **iOS — Persistenza sessione**: la sessione viene salvata anche in una copia protetta (cookie + IndexedDB) che sopravvive alla chiusura dell'app; al rientro l'utente resta collegato senza rifare l'accesso (fino a 30 giorni).
- **Android — Persistenza preferenze**: tema, lingua, foto del titolare e dati del profilo vengono scritti direttamente sul profilo account, quindi resistono alla cancellazione dei dati locali del WebView.
- **Sincronizzazione più frequente**: le preferenze si sincronizzano con il cloud ogni 30 secondi e al ritorno in primo piano dopo 10 secondi.
- **Time Machine**: filtri Anno, Tipo e Lingua raggruppati su un'unica riga con 3 menu a tendina.
- **World Alert**: le notizie vengono ordinate dando priorità alla lingua scelta dal titolare, poi all'inglese, poi alle altre lingue.
- **Icone 3D**: icone ritagliate senza bordi vuoti e stellina preferiti ridotta.
- **Fix paginazione notizie**: il pulsante "Carica altro" ora si attiva correttamente quando arrivano 10 articoli.
- **Fix validazione acquisti Apple**: la chiave privata `.p8` viene normalizzata e supporta sia il formato PKCS#8 che SEC1.

### Note tecniche

- Il codice React del frontend è stato pubblicato su `https://gemellodigitale.io`.
- Per vedere le correzioni sul dispositivo è necessario rigenerare le build native Android e iOS dalla **dashboard WebToNative**, usando l'URL pubblicato come sorgente.
- Versionamento Android consigliato: `versionName` **1.0.2**, `versionCode` **42**.

---

## v40 (Android)

**Data:** 2026-07-28
**Versione precedente:** 1.0.1 (versionCode 41)
**Versione corrente:** 40 (versionCode 30)

### Cambiamenti principali

- **Aggiornamento Target SDK a 36 (Android 16)** per soddisfare i nuovi requisiti di Google Play Console per app e aggiornamenti pubblicati dal 31 agosto 2026 in poi.
- Generazione nuova build nativa Android tramite **WebToNative (W2N)** con versione app e codice versione aggiornati.
- Build AAB rigenerata dalla dashboard W2N e caricata su Google Play Console come nuova release.

### Compliance Google Play

A partire dal 31 agosto 2026 le nuove app e gli aggiornamenti devono targettizzare Android 16 (API 36). Questa release aggiorna la build nativa Android tramite WebToNative per essere conforme al nuovo requisito. È possibile richiedere una proroga temporanea fino al 1 novembre 2026 direttamente dalla Play Console se necessario.

### Note tecniche

- L'aggiornamento del Target SDK e il versionamento sono gestiti lato WebToNative (native shell Android); non sono state apportate modifiche al codice React dell'app.
- La AAB è stata generata dalla dashboard WebToNative e caricata su Google Play Console.

---

## v1.0.1 (Android)

**Data:** 2026-07-19
**Versione precedente:** 1.0.1 (versionCode 41)
**Versione corrente:** 1.0.1 (versionCode 41)

### Cambiamenti principali

- **Aggiornamento Target SDK a 36 (Android 16)** per soddisfare i nuovi requisiti di Google Play Console per app e aggiornamenti pubblicati dal 31 agosto 2026 in poi.
- Incremento del `versionCode` da 40 a 41 e del `versionName` a 1.0.1.

### Compliance Google Play

A partire dal 31 agosto 2026 le nuove app e gli aggiornamenti devono targettizzare Android 16 (API 36). Questa release aggiorna la build nativa Android tramite WebToNative per essere conforme al nuovo requisito. È possibile richiedere una proroga temporanea fino al 1 novembre 2026 direttamente dalla Play Console se necessario.

### Note tecniche

- L'aggiornamento del Target SDK è gestito lato WebToNative (native shell Android); non sono state apportate modifiche al codice React dell'app.
- L'AAB è stato rigenerato dalla dashboard WebToNative e caricato su Google Play Console come nuova release.

---

# Release Notes — Gemello 3AI

## v1.0.2 — Native build requested (Android / iOS)

**Date:** 2026-09-17  
**Previous version:** 1.0.1 (Android versionCode 41)  
**Current version:** **1.0.2** (Android versionCode 42) / new iOS build

### Main changes

- **iOS — Session persistence**: the session is also saved to a protected copy (cookie + IndexedDB) that survives app closure; on reopening, the user stays signed in without logging in again (up to 30 days).
- **Android — Preferences persistence**: theme, language, owner's photo and profile data are now written directly to the online profile, so they survive local WebView data cleanup.
- **More frequent sync**: preferences sync with the cloud every 30 seconds and 10 seconds after returning to the foreground.
- **Time Machine**: Year, Type and Language filters grouped in a single row with 3 dropdown menus.
- **World Alert**: news articles are now ordered with the owner's chosen language first, then English, then other languages.
- **3D icons**: icons cropped with no empty outer borders and reduced favorites star.
- **News pagination fix**: the "Load more" button now correctly enables when 10 articles arrive.
- **Apple purchase validation fix**: the `.p8` private key is normalized and supports both PKCS#8 and SEC1 formats.

### Technical notes

- The React frontend code has been published to `https://gemellodigitale.io`.
- To see the fixes on the device, regenerate the native Android and iOS builds from the **WebToNative dashboard**, using the published URL as source.
- Recommended Android versioning: `versionName` **1.0.2**, `versionCode` **42**.

---

## v40 (Android)

**Date:** 2026-07-28
**Previous version:** 1.0.1 (versionCode 41)
**Current version:** 40 (versionCode 30)

### Main changes

- **Updated Target SDK to 36 (Android 16)** to meet the new Google Play Console requirements for apps and updates published from 31 August 2026 onwards.
- Generated a new native Android build via **WebToNative (W2N)** with updated app version and version code.
- AAB regenerated from the W2N dashboard and uploaded to Google Play Console as a new release.

### Google Play compliance

From 31 August 2026 new apps and updates must target Android 16 (API 36). This release updates the native Android build via WebToNative to comply with the new requirement. A one-time extension until 1 November 2026 can be requested from the Play Console if needed.

### Technical notes

- The Target SDK update and versioning are managed on the WebToNative side (Android native shell); no changes were made to the React app code.
- The AAB was generated from the WebToNative dashboard and uploaded to Google Play Console.

---

## v1.0.1 (Android)

**Date:** 2026-07-19
**Previous version:** 1.0.0 (versionCode 40)
**Current version:** 1.0.1 (versionCode 41)

### Main changes

- **Updated Target SDK to 36 (Android 16)** to meet the new Google Play Console requirements for apps and updates published from 31 August 2026 onwards.
- Bumped `versionCode` from 40 to 41 and `versionName` to 1.0.1.

### Google Play compliance

From 31 August 2026 new apps and updates must target Android 16 (API 36). This release updates the native Android build via WebToNative to comply with the new requirement. A one-time extension until 1 November 2026 can be requested from the Play Console if needed.

### Technical notes

- The Target SDK update is managed on the WebToNative side (Android native shell); no changes were made to the React app code.
- The AAB was regenerated from the WebToNative dashboard and uploaded to Google Play Console as a new release.
