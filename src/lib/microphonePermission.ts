// src/lib/microphonePermission.ts
// Gestione centralizzata dei permessi del microfono:
// - stato permesso (granted/prompt/denied)
// - messaggi d'errore chiari in italiano
// - istruzioni per riattivarlo se l'utente lo ha bloccato per errore

export type MicPermissionState = "granted" | "prompt" | "denied" | "unknown";

/** Legge lo stato attuale del permesso microfono (dove supportato). */
export async function getMicPermissionState(): Promise<MicPermissionState> {
  try {
    if (!("permissions" in navigator)) return "unknown";
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state as MicPermissionState;
  } catch {
    return "unknown";
  }
}

/** True se l'errore getUserMedia indica un blocco del permesso. */
export function isMicPermissionDenied(err: unknown): boolean {
  if (err instanceof DOMException) {
    return err.name === "NotAllowedError" || err.name === "SecurityError";
  }
  return /notallowed|permission|denied/i.test((err as Error)?.message ?? "");
}

/** True se il microfono non esiste o non è trovato. */
export function isMicNotFound(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === "NotFoundError" || err.name === "OverconstrainedError")
  );
}

/** Messaggio chiaro e azionabile per l'utente. */
export function micErrorMessage(err: unknown): string {
  if (isMicPermissionDenied(err)) {
    return "Accesso al microfono bloccato. Riattivalo dalle impostazioni del sito e riprova.";
  }
  if (isMicNotFound(err)) {
    return "Nessun microfono trovato sul dispositivo.";
  }
  if (err instanceof DOMException && err.name === "NotReadableError") {
    return "Il microfono è occupato da un'altra app. Chiudila e riprova.";
  }
  return `Microfono non accessibile: ${(err as Error)?.message ?? "errore sconosciuto"}`;
}

/** Istruzioni dettagliate per piattaforma, mostrate quando il permesso è negato. */
export const MIC_UNBLOCK_INSTRUCTIONS: { platform: string; steps: string }[] = [
  {
    platform: "Browser (Chrome/Safari)",
    steps: "Tocca l'icona a lucchetto nella barra degli indirizzi → Autorizzazioni → Microfono → Consenti, poi ricarica la pagina.",
  },
  {
    platform: "iPhone / iPad",
    steps: "Impostazioni → Safari (o l'app) → Microfono → Consenti. Oppure: aA nella barra indirizzi → Impostazioni sito web → Microfono.",
  },
  {
    platform: "Android",
    steps: "Impostazioni → App → Gemello → Autorizzazioni → Microfono → Consenti.",
  },
];

/** True se il messaggio salvato descrive un problema di permesso/accesso al microfono. */
export function isMicPermissionErrorMessage(msg?: string | null): boolean {
  return /microfono|microphone|permission|notallowed|denied/i.test(msg ?? "");
}
