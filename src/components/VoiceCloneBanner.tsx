import { useEffect, useState } from "react";
import { Mic, X, ChevronRight, AlertTriangle, Loader2, CheckCircle2, Clock } from "lucide-react";
import {
  loadVoiceCloneStatus,
  saveVoiceCloneStatus,
  friendlyVoiceCloneError,
  STAGE_LABEL,
  STAGE_HINT,
  STAGE_CLASS,
  VOICE_CLONE_STATUS_EVENT,
  type VoiceCloneStage,
  type VoiceCloneStatus,
} from "@/lib/voiceCloneStatus";
import {
  getMicPermissionState,
  micErrorMessage,
  isMicPermissionErrorMessage,
} from "@/lib/microphonePermission";

const SESSION_DISMISS_KEY = "voice_clone_banner_dismissed";

export type VoiceCloneOnboardingPref = VoiceCloneStatus;

/** Marks the voice-clone onboarding as completed (cloud-synced across devices). */
export async function markVoiceCloneCompleted() {
  await saveVoiceCloneStatus({ done: true, stage: "completed" });
  window.dispatchEvent(new CustomEvent("gemello:voice-clone-done"));
}

const StageIcon = ({ stage }: { stage: VoiceCloneStage }) => {
  if (stage === "processing") return <Loader2 className="h-3 w-3 animate-spin" />;
  if (stage === "queued") return <Clock className="h-3 w-3" />;
  if (stage === "completed") return <CheckCircle2 className="h-3 w-3" />;
  if (stage === "error") return <AlertTriangle className="h-3 w-3" />;
  return null;
};

interface Props {
  onOpen: () => void;
}

const VoiceCloneBanner = ({ onOpen }: Props) => {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<VoiceCloneStatus | null>(null);
  const [retrying, setRetrying] = useState(false);
  /** Permesso microfono bloccato: stato locale, mai persistito. */
  const [micBlocked, setMicBlocked] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const apply = (pref: VoiceCloneStatus | null) => {
      if (cancelled) return;
      // Gli errori di permesso microfono non devono mai rendere il banner
      // "in errore": sono locali/transitori. Mostriamo lo stato neutro
      // con il pulsante "Sblocca microfono".
      let next = pref;
      if (pref?.stage === "error" && isMicPermissionErrorMessage(pref.message)) {
        next = { ...pref, stage: "not_started", message: undefined };
        setMicBlocked(true);
        setMicNotice("Consenti l'accesso al microfono per registrare la tua voce.");
      }
      setStatus(next);
      const done = next?.done || next?.stage === "completed";
      const dismissed = sessionStorage.getItem(SESSION_DISMISS_KEY) === "1";
      setVisible(!done && !dismissed);
    };


    void (async () => {
      const pref = await loadVoiceCloneStatus();
      const micState = await getMicPermissionState();
      if (cancelled) return;
      setMicBlocked(micState === "denied");

      // Errore microfono legacy salvato in cloud: ripulisci se il permesso
      // non è più esplicitamente negato.
      if (pref?.stage === "error" && isMicPermissionErrorMessage(pref.message) && micState !== "denied") {
        const reset: VoiceCloneStatus = { stage: "not_started" };
        void saveVoiceCloneStatus(reset);
        apply(reset);
        return;
      }
      // Errore microfono legacy con permesso ancora negato: mostra UI neutra.
      if (pref?.stage === "error" && isMicPermissionErrorMessage(pref.message)) {
        apply({ ...pref, stage: "not_started", message: undefined });
        return;
      }
      apply(pref);
    })();

    const onStatus = (e: Event) => apply((e as CustomEvent<VoiceCloneStatus>).detail ?? null);
    const hide = () => setVisible(false);
    window.addEventListener(VOICE_CLONE_STATUS_EVENT, onStatus);
    window.addEventListener("gemello:voice-clone-done", hide);
    return () => {
      cancelled = true;
      window.removeEventListener(VOICE_CLONE_STATUS_EVENT, onStatus);
      window.removeEventListener("gemello:voice-clone-done", hide);
    };
  }, []);

  if (!visible) return null;

  const stage: VoiceCloneStage = status?.stage ?? "not_started";
  const isError = stage === "error";
  const description = isError
    ? friendlyVoiceCloneError(status?.message)
    : micNotice ?? STAGE_HINT[stage];

  const retryMic = async () => {
    setRetrying(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      setMicBlocked(false);
      setMicNotice(null);
      setStatus({ stage: "not_started" });
    } catch (err) {
      setMicBlocked(true);
      setMicNotice(micErrorMessage(err));
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      className={`relative rounded-2xl border p-4 flex items-center gap-3 ${
        isError ? "border-destructive/40 bg-destructive/10" : "border-primary/30 bg-primary/10"
      }`}
    >
      <div className="w-11 h-11 rounded-xl bg-gradient-primary flex items-center justify-center flex-shrink-0">
        <Mic className="h-5 w-5 text-primary-foreground" />
      </div>
      <button onClick={onOpen} className="flex-1 text-left min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-display font-bold text-sm">Clono la mia voce e addestro il mio gemello (solo 1 volta)</p>
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wide px-2 py-0.5 rounded-full border ${STAGE_CLASS[stage]}`}
          >
            <StageIcon stage={stage} />
            {STAGE_LABEL[stage]}
          </span>
        </div>
        <p className={`text-xs leading-snug mt-0.5 ${isError ? "text-destructive" : "text-muted-foreground"}`}>
          {description}
        </p>
      </button>
      {micBlocked && (
        <button
          onClick={(e) => { e.stopPropagation(); void retryMic(); }}
          disabled={retrying}
          className="flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border border-primary/50 text-primary hover:bg-primary/10 disabled:opacity-60"
        >
          {retrying ? "Verifico…" : "Sblocca microfono"}
        </button>
      )}
      <ChevronRight className="h-5 w-5 text-primary flex-shrink-0" />

      <button
        aria-label="Chiudi"
        onClick={(e) => {
          e.stopPropagation();
          sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
          setVisible(false);
        }}
        className="absolute top-2 right-2 p-1 rounded-md text-muted-foreground hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export default VoiceCloneBanner;
