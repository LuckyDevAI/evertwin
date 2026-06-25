# TopTickets — Checklist Login & Permessi iOS

Riferimento specifico per il progetto **TopTickets** (distinto da Gemello 3AI). Da consultare ogni volta che Apple chiede chiarimenti su autenticazione, biometria o permessi nativi (Guideline 2.1, 2.5.1, 4.0, 5.1.1).

## 1. Login providers attesi

Tutte e tre le pagine di login devono offrire **Email/Password + Google + Apple** e mostrare lo stesso set di pulsanti.

| Pagina | File | Apple | Google | Biometria login |
| --- | --- | --- | --- | --- |
| `/auth` | `src/pages/Auth.tsx` | `AppleLoginButton` | `lovable.auth.signInWithOAuth('google')` | `BiometricAuthButton` |
| `/client-login` | `src/pages/ClientLogin.tsx` | `AppleLoginButton` | `lovable.auth.signInWithOAuth('google')` | `BiometricAuthButton` (solo in modalità login) |
| `/professional-login` | `src/pages/ProfessionalLogin.tsx` | `AppleLoginButton` | `lovable.auth.signInWithOAuth('google')` | `BiometricAuthButton` (solo in modalità login) |

Regole:
- **Mai** chiamare `supabase.auth.signInWithOAuth` direttamente — sempre `lovable.auth.signInWithOAuth(...)` dal modulo `@/integrations/lovable`.
- `AppleLoginButton` resta visibile su iOS e web; viene nascosto solo sul wrapper Android nativo (`isNative && /android/i.test(userAgent)`).
- Se Apple cita la Guideline 4.8 "Sign in with Apple", verificare che il pulsante Apple compaia ovunque siano presenti Google/Facebook/altri provider terzi.

## 2. Biometria (Face ID / Touch ID / WebAuthn)

Tre punti di contatto, tutti obbligatori:
1. **Login rapido** — `src/components/BiometricAuthButton.tsx` su tutte e 3 le pagine di login (solo in tab "Accedi", mai in "Registrati").
2. **Enrollment post-login** — `BiometricEnrollmentDialog` (`src/components/BiometricEnrollmentDialog.tsx`) attivato via `useBiometricEnrollmentPrompt()` dopo il primo login con password.
3. **Gestione utente** — `BiometricSetup` nella UserDashboard (`src/pages/UserDashboard.tsx`, tab Impostazioni).

Hook condiviso: `src/hooks/use-webauthn.tsx`. Verifica platform authenticator con `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()`.

## 3. Permission Checklist screen

Apple deve poter trovare in un'unica schermata tutti i prompt nativi. Percorso reviewer:

**Login → Profilo → Impostazioni → Permessi App** → route `/permessi` (alias `/permissions`).

File: `src/pages/PermissionChecklist.tsx`. Card obbligatorie:

| Permesso | Trigger | Note |
| --- | --- | --- |
| 📷 Fotocamera | `navigator.mediaDevices.getUserMedia({ video })` | usata in `/ticket-validation` (`src/pages/TicketValidation.tsx`) |
| 📍 Posizione | `navigator.geolocation.getCurrentPosition` | usata in `/events-map` (`src/pages/EventsMap.tsx`) |
| 🔐 Face ID / Touch ID | WebAuthn registration | usata in `BiometricSetup` |
| 🔔 Notifiche Push | `Notification.requestPermission()` + FCM | usata da `PushNotificationPrompt` |

Badge di stato richiesti: **Concesso** (verde), **Negato** (rosso), **Da richiedere** (ambra), **Non disponibile** (grigio). Touch target ≥ 44×44 px (Apple HIG).

## 4. Info.plist — stringhe iOS obbligatorie

Senza queste stringhe Apple rigetta in automatico. Controllare in `ios/App/App/Info.plist` (o `webtonative.json` per il wrapper WebToNative):

```xml
<key>NSCameraUsageDescription</key>
<string>TopTickets usa la fotocamera per scansionare i QR code dei biglietti durante la validazione all'ingresso degli eventi.</string>

<key>NSLocationWhenInUseUsageDescription</key>
<string>TopTickets usa la tua posizione per mostrarti gli eventi più vicini sulla mappa.</string>

<key>NSFaceIDUsageDescription</key>
<string>TopTickets usa Face ID per consentirti un accesso rapido e sicuro al tuo account.</string>
```

Le notifiche push non richiedono stringa — vengono richieste automaticamente via `UNUserNotificationCenter`.

## 5. Checklist pre-submission (eseguire in ordine)

1. `rg -n "AppleLoginButton|BiometricAuthButton" src/pages/Auth.tsx src/pages/ClientLogin.tsx src/pages/ProfessionalLogin.tsx` — devono comparire entrambi in ogni file.
2. `rg -n "lovable\.auth\.signInWithOAuth\('google'" src/pages` — almeno 3 occorrenze (una per pagina di login).
3. `rg -n "supabase\.auth\.signInWithOAuth" src` — deve essere **vuoto** (uso diretto vietato).
4. Aprire `/permessi` da utente loggato e verificare che le 4 card si carichino.
5. Verificare le 3 chiavi Info.plist presenti e con copy in italiano.
6. Registrare uno screen recording reale del percorso reviewer (Login → Profilo → Impostazioni → Permessi App → tap su ogni card per innescare il prompt).

## 6. Risposta tipo per il Resolution Center (EN)

> The app offers Sign in with Apple, Google, and Email/Password on all login pages (`/auth`, `/client-login`, `/professional-login`). Biometric authentication (Face ID / Touch ID) is available both as a quick-login button on each login page and as an enrollment dialog after the first successful password login.
>
> To review every native permission prompt in one place, the reviewer can navigate: **Login → Profile → Settings → App Permissions** (route `/permissions`). This screen lists Camera, Location, Face ID, and Push Notifications with real-time status badges and buttons that trigger the native iOS prompt.

Adattare aggiungendo la Guideline citata e il riferimento alla submission corrente.
