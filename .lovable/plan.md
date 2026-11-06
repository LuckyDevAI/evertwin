# Passaggio da WebToNative a Capacitor (Android prima, iPhone dopo)

Obiettivo: la nuova app Android firmata con la chiave esistente deve avere tutte le funzioni dell'app attuale, senza WebToNative. Il sito web e l'app WebToNative attuale continuano a funzionare come oggi finché la nuova app non è pronta.

## Cosa ricolleghiamo
1. **Riconoscimento app**: l'app capisce se gira dentro Capacitor (oltre a WebToNative), così le schermate da telefono restano uguali.
2. **Sessione salvata**: resti collegato 30 giorni, con il salvataggio sicuro del telefono.
3. **Passkey / impronta**: accesso biometrico con il plugin Capacitor.
4. **Acquisti in-app Google Play**: acquisto e ripristino dei piani di spazio cloud, verificati dal server come oggi.
5. **Notifiche push e Telfy**: OneSignal con il plugin ufficiale, registrazione del telefono sul tuo account, numerino sull'icona.
6. **Vibrazione, barra di stato, schermata d'avvio**.
7. **Link esterni** (WhatsApp, telefono, menu laterale) aperti in modo corretto.

## Ordine
- Prima Android (risolve l'avviso di Google), poi iPhone.
- Ogni funzione va provata da te sul telefono prima di pubblicare.

## Dettagli tecnici
- Adattatore unico `nativePlatform` (wtn | capacitor | web); i moduli esistenti (`durableSession`, `nativePasskey`, `iap`, `telfyNative`, `useHapticFeedback`, `useIsNativeApp`) scelgono il ramo giusto, il ramo WTN resta intatto.
- Plugin: @capacitor/preferences + secure storage, biometria, @capacitor/haptics, @capacitor/status-bar, @capacitor/splash-screen, @capacitor/app, onesignal-cordova-plugin, plugin billing Google Play (cordova-plugin-purchase).
- Servono dal tuo PC: `npx cap sync` dopo ogni passo; App ID OneSignal già presente.
- Test unitari sull'adattatore piattaforma.
