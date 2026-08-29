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

  useEffect(() => {
    let cancelled = false;

    const apply = (pref: VoiceCloneStatus | null) => {
      if (cancelled) return;
      setStatus(pref);
      const done = pref?.done || pref?.stage === "completed";
      const dismissed = sessionStorage.getItem(SESSION_DISMISS_KEY) === "1";
      // Un errore va sempre mostrato, anche se il banner era stato chiuso.
      setVisible(!done && (!dismissed || pref?.stage === "error"));
    };

    void loadVoiceCloneStatus().then(apply);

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
    : STAGE_HINT[stage];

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
          <p className="font-display font-bold text-sm">Clona la mia voce</p>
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
