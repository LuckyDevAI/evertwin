import type { LanguageId } from "@/i18n/translations";

const it = {
  title: "Accesso biometrico",
  prompt: "Attivare biometria / passkey?",
  description: "Conferma l’accesso con Face ID, Touch ID, impronta o codice del dispositivo. I dati biometrici restano sul dispositivo.",
  activate: "Attiva biometria / passkey",
  activating: "Attivazione…",
  later: "Non ora",
  enabled: "Biometria / passkey attiva",
  unavailable: "Biometria / passkey non disponibile su questo dispositivo",
  error: "Attivazione non riuscita. Riprova: puoi continuare a usare l’account.",
  cancelled: "Attivazione annullata. Puoi riprovare quando vuoi.",
  loadError: "Impossibile verificare la biometria. Riprova.",
  retry: "Riprova",
  success: "Biometria / passkey attivata",
};

type Copy = typeof it;
const en: Copy = {
  title: "Biometric sign-in", prompt: "Enable biometrics / passkey?",
  description: "Confirm sign-in with Face ID, Touch ID, fingerprint or your device PIN. Biometric data stays on your device.",
  activate: "Enable biometrics / passkey", activating: "Enabling…", later: "Not now",
  enabled: "Biometrics / passkey enabled", unavailable: "Biometrics / passkey unavailable on this device",
  error: "Could not enable biometrics. Try again: you can still use your account.",
  cancelled: "Setup cancelled. You can try again whenever you like.", loadError: "Could not check biometrics. Try again.",
  retry: "Try again", success: "Biometrics / passkey enabled",
};

const copies: Partial<Record<LanguageId, Copy>> = {
  it, en, "en-us": en,
  es: { title: "Acceso biométrico", prompt: "¿Activar biometría / passkey?", description: "Confirma el acceso con Face ID, Touch ID, huella o código del dispositivo. Los datos biométricos permanecen en el dispositivo.", activate: "Activar biometría / passkey", activating: "Activando…", later: "Ahora no", enabled: "Biometría / passkey activada", unavailable: "Biometría / passkey no disponible en este dispositivo", error: "No se pudo activar. Inténtalo de nuevo: puedes seguir usando tu cuenta.", cancelled: "Activación cancelada. Puedes intentarlo de nuevo cuando quieras.", loadError: "No se pudo comprobar la biometría. Inténtalo de nuevo.", retry: "Reintentar", success: "Biometría / passkey activada" },
  fr: { title: "Connexion biométrique", prompt: "Activer la biométrie / passkey ?", description: "Confirmez la connexion avec Face ID, Touch ID, votre empreinte ou le code de l’appareil. Les données biométriques restent sur l’appareil.", activate: "Activer la biométrie / passkey", activating: "Activation…", later: "Pas maintenant", enabled: "Biométrie / passkey activée", unavailable: "Biométrie / passkey indisponible sur cet appareil", error: "Échec de l’activation. Réessayez : vous pouvez continuer à utiliser votre compte.", cancelled: "Activation annulée. Vous pouvez réessayer quand vous voulez.", loadError: "Impossible de vérifier la biométrie. Réessayez.", retry: "Réessayer", success: "Biométrie / passkey activée" },
  de: { title: "Biometrische Anmeldung", prompt: "Biometrie / Passkey aktivieren?", description: "Bestätige die Anmeldung mit Face ID, Touch ID, Fingerabdruck oder Gerätecode. Biometrische Daten bleiben auf dem Gerät.", activate: "Biometrie / Passkey aktivieren", activating: "Aktivierung…", later: "Nicht jetzt", enabled: "Biometrie / Passkey aktiviert", unavailable: "Biometrie / Passkey auf diesem Gerät nicht verfügbar", error: "Aktivierung fehlgeschlagen. Versuche es erneut: Dein Konto bleibt nutzbar.", cancelled: "Aktivierung abgebrochen. Du kannst es jederzeit erneut versuchen.", loadError: "Biometrie konnte nicht geprüft werden. Versuche es erneut.", retry: "Erneut versuchen", success: "Biometrie / Passkey aktiviert" },
  pt: { title: "Acesso biométrico", prompt: "Ativar biometria / passkey?", description: "Confirma o acesso com Face ID, Touch ID, impressão digital ou código do dispositivo. Os dados biométricos ficam no dispositivo.", activate: "Ativar biometria / passkey", activating: "A ativar…", later: "Agora não", enabled: "Biometria / passkey ativa", unavailable: "Biometria / passkey indisponível neste dispositivo", error: "Não foi possível ativar. Tenta novamente: podes continuar a usar a conta.", cancelled: "Ativação cancelada. Podes tentar novamente quando quiseres.", loadError: "Não foi possível verificar a biometria. Tenta novamente.", retry: "Tentar novamente", success: "Biometria / passkey ativada" },
  nl: { title: "Biometrisch inloggen", prompt: "Biometrie / passkey inschakelen?", description: "Bevestig met Face ID, Touch ID, vingerafdruk of je apparaatcode. Biometrische gegevens blijven op het apparaat.", activate: "Biometrie / passkey inschakelen", activating: "Inschakelen…", later: "Niet nu", enabled: "Biometrie / passkey ingeschakeld", unavailable: "Biometrie / passkey niet beschikbaar op dit apparaat", error: "Inschakelen mislukt. Probeer opnieuw: je kunt je account blijven gebruiken.", cancelled: "Inschakelen geannuleerd. Je kunt het later opnieuw proberen.", loadError: "Biometrie kon niet worden gecontroleerd. Probeer opnieuw.", retry: "Opnieuw proberen", success: "Biometrie / passkey ingeschakeld" },
  pl: { title: "Logowanie biometryczne", prompt: "Włączyć biometrię / passkey?", description: "Potwierdź dostęp za pomocą Face ID, Touch ID, odcisku palca lub kodu urządzenia. Dane biometryczne pozostają na urządzeniu.", activate: "Włącz biometrię / passkey", activating: "Włączanie…", later: "Nie teraz", enabled: "Biometria / passkey włączona", unavailable: "Biometria / passkey niedostępna na tym urządzeniu", error: "Nie udało się włączyć. Spróbuj ponownie: nadal możesz korzystać z konta.", cancelled: "Anulowano włączanie. Możesz spróbować ponownie później.", loadError: "Nie można sprawdzić biometrii. Spróbuj ponownie.", retry: "Spróbuj ponownie", success: "Biometria / passkey włączona" },
  sv: { title: "Biometrisk inloggning", prompt: "Aktivera biometri / passkey?", description: "Bekräfta med Face ID, Touch ID, fingeravtryck eller enhetens kod. Biometriska data stannar på enheten.", activate: "Aktivera biometri / passkey", activating: "Aktiverar…", later: "Inte nu", enabled: "Biometri / passkey aktiverad", unavailable: "Biometri / passkey är inte tillgänglig på enheten", error: "Aktiveringen misslyckades. Försök igen: du kan fortsätta använda kontot.", cancelled: "Aktiveringen avbröts. Du kan försöka igen senare.", loadError: "Kunde inte kontrollera biometri. Försök igen.", retry: "Försök igen", success: "Biometri / passkey aktiverad" },
  da: { title: "Biometrisk login", prompt: "Aktivér biometri / passkey?", description: "Bekræft med Face ID, Touch ID, fingeraftryk eller enhedens kode. Biometriske data bliver på enheden.", activate: "Aktivér biometri / passkey", activating: "Aktiverer…", later: "Ikke nu", enabled: "Biometri / passkey aktiveret", unavailable: "Biometri / passkey er ikke tilgængelig på enheden", error: "Aktivering mislykkedes. Prøv igen: du kan stadig bruge kontoen.", cancelled: "Aktivering annulleret. Du kan prøve igen senere.", loadError: "Kunne ikke kontrollere biometri. Prøv igen.", retry: "Prøv igen", success: "Biometri / passkey aktiveret" },
  no: { title: "Biometrisk innlogging", prompt: "Aktivere biometri / passkey?", description: "Bekreft med Face ID, Touch ID, fingeravtrykk eller enhetens kode. Biometriske data blir på enheten.", activate: "Aktiver biometri / passkey", activating: "Aktiverer…", later: "Ikke nå", enabled: "Biometri / passkey aktivert", unavailable: "Biometri / passkey er ikke tilgjengelig på enheten", error: "Aktivering mislyktes. Prøv igjen: du kan fortsatt bruke kontoen.", cancelled: "Aktivering avbrutt. Du kan prøve igjen senere.", loadError: "Kunne ikke kontrollere biometri. Prøv igjen.", retry: "Prøv igjen", success: "Biometri / passkey aktivert" },
  fi: { title: "Biometrinen kirjautuminen", prompt: "Otetaanko biometria / passkey käyttöön?", description: "Vahvista Face ID:llä, Touch ID:llä, sormenjäljellä tai laitteen koodilla. Biometriset tiedot pysyvät laitteessa.", activate: "Ota biometria / passkey käyttöön", activating: "Otetaan käyttöön…", later: "Ei nyt", enabled: "Biometria / passkey käytössä", unavailable: "Biometria / passkey ei ole käytettävissä tällä laitteella", error: "Käyttöönotto epäonnistui. Yritä uudelleen: voit edelleen käyttää tiliäsi.", cancelled: "Käyttöönotto peruutettiin. Voit yrittää uudelleen myöhemmin.", loadError: "Biometriaa ei voitu tarkistaa. Yritä uudelleen.", retry: "Yritä uudelleen", success: "Biometria / passkey käytössä" },
};

export function biometricSetupCopy(language: LanguageId): Copy {
  return copies[language] ?? en;
}