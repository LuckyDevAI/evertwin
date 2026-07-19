# Note di Release — Gemello 3AI

## v1.0.1 (Android)

**Data:** 2026-07-19  
**Versione precedente:** 1.0.0 (versionCode 40)  
**Versione corrente:** 1.0.1 (versionCode 41)

### Cambiamenti principali

- **Aggiornamento Target SDK a 36 (Android 16)** per soddisfare i nuovi requisiti di Google Play Console per app e aggiornamenti pubblicati dal 31 agosto 2026 in poi.
- Incremento del `versionCode` da 40 a 41 e del `versionName` a 1.0.1.

### Compliance Google Play

A partire dal 31 agosto 2026 le nuove app e gli aggiornamenti devono targettizzare Android 16 (API 36). Questa release aggiorna la build nativa Android tramite WebToNative per essere conforme al nuovo requisito. È possibile richiedere una proroga temporanea fino al 1 novembre 2026 direttamente dalla Play Console se necessario.

### Note tecniche

- L’aggiornamento del Target SDK è gestito lato WebToNative (native shell Android); non sono state apportate modifiche al codice React dell’app.
- L’AAB è stato rigenerato dalla dashboard WebToNative e caricato su Google Play Console come nuova release.

---

# Release Notes — Gemello 3AI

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
