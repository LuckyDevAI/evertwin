// Stato di avanzamento del clone vocale, condiviso tra il banner in home
// e la sezione "Addestro il mio Gemello clonando la mia voce". Sincronizzato sull'account (user_preferences).
import { loadPreference, savePreference, PREF_KEYS } from "@/lib/userPreferences";
import { isMicPermissionErrorMessage } from "@/lib/microphonePermission";

export type VoiceCloneStage =
  | "not_started"   // nessuna registrazione
  | "queued"        // registrazione pronta, in coda per l'analisi
  | "processing"    // analisi/elaborazione in corso
  | "completed"     // profilo vocale creato
  | "error";        // qualcosa è andato storto

export interface VoiceCloneStatus {
  done?: boolean;
  stage?: VoiceCloneStage;
  message?: string;
  updatedAt?: string;
}

export const VOICE_CLONE_STATUS_EVENT = "gemello:voice-clone-status";

export const STAGE_LABEL: Record<VoiceCloneStage, string> = {
  not_started: "Da iniziare",
  queued: "In coda",
  processing: "In elaborazione",
  completed: "Completato",
  error: "Errore",
};

export const STAGE_HINT: Record<VoiceCloneStage, string> = {
  not_started: "Registra un breve campione: il tuo Gemello parlerà con la tua voce.",
  queued: "Registrazione pronta: dai un nome al profilo per avviare l'analisi.",
  processing: "Stiamo analizzando la tua voce (tono, formanti, prosodia). Non chiudere la pagina.",
  completed: "Il tuo profilo vocale è pronto e sincronizzato sull'account.",
  error: "Si è verificato un problema durante la clonazione.",
};

/** Classi Tailwind (token semantici / colori vividi) per il badge di stato. */
export const STAGE_CLASS: Record<VoiceCloneStage, string> = {
  not_started: "bg-muted text-muted-foreground border-border",
  queued: "bg-amber-500/15 text-amber-400 border-amber-500/40",
  processing: "bg-blue-500/15 text-blue-400 border-blue-500/40",
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  error: "bg-destructive/15 text-destructive border-destructive/40",
};

/** Traduce errori tecnici in messaggi chiari per l'utente. */
export function friendlyVoiceCloneError(raw?: string | null): string {
  const msg = (raw ?? "").toLowerCase();
  if (!msg) return "Errore sconosciuto durante la clonazione vocale. Riprova.";
  if (msg.includes("microfono") || msg.includes("permission") || msg.includes("notallowed"))
    return "Microfono non accessibile: consenti l'accesso al microfono nelle impostazioni e riprova.";
  if (msg.includes("notfound") || msg.includes("device"))
    return "Nessun microfono rilevato su questo dispositivo.";
  if (msg.includes("decodifica") || msg.includes("decode"))
    return "Audio non leggibile: la registrazione è danneggiata o troppo breve. Registra di nuovo (almeno 5 secondi).";
  if (msg.includes("nessuna registrazione"))
    return "Nessuna registrazione disponibile: premi REC e parla per almeno 5 secondi.";
  if (msg.includes("nessun profilo"))
    return "Nessun profilo vocale selezionato: creane uno o selezionalo dalla lista.";
  if (msg.includes("analisi"))
    return "Analisi della voce fallita: prova a registrare in un ambiente più silenzioso.";
  if (msg.includes("tts") || msg.includes("edge function") || msg.includes("fetch") || msg.includes("network"))
    return "Servizio vocale non raggiungibile: controlla la connessione e riprova tra poco.";
  return raw as string;
}

export async function loadVoiceCloneStatus(): Promise<VoiceCloneStatus | null> {
  return loadPreference<VoiceCloneStatus>(PREF_KEYS.voiceClone);
}

/**
 * Salva lo stato sull'account e notifica le altre viste aperte.
 * Il flag `done` (clone già completato) non viene mai perso: una volta
 * completato, errori o stati transitori non fanno riapparire il banner.
 * Gli errori di permesso microfono NON vengono persistiti: sono transitori
 * e locali al dispositivo, altrimenti il banner resterebbe rosso per sempre.
 */
export async function saveVoiceCloneStatus(status: VoiceCloneStatus): Promise<void> {
  if (status.stage === "error" && isMicPermissionErrorMessage(status.message)) return;
  const prev = await loadVoiceCloneStatus().catch(() => null);
  const wasDone = prev?.done === true || prev?.stage === "completed";
  const payload: VoiceCloneStatus = {
    ...status,
    done: status.done ?? (wasDone || undefined),
    updatedAt: new Date().toISOString(),
  };
  window.dispatchEvent(new CustomEvent(VOICE_CLONE_STATUS_EVENT, { detail: payload }));
  await savePreference(PREF_KEYS.voiceClone, payload);
}

