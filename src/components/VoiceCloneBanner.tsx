import { useEffect, useState } from "react";
import { Mic, X, ChevronRight } from "lucide-react";
import { loadPreference, savePreference, PREF_KEYS } from "@/lib/userPreferences";

const SESSION_DISMISS_KEY = "voice_clone_banner_dismissed";

export type VoiceCloneOnboardingPref = { done?: boolean };

/** Marks the voice-clone onboarding as completed (cloud-synced across devices). */
export async function markVoiceCloneCompleted() {
  await savePreference(PREF_KEYS.voiceClone, { done: true });
  window.dispatchEvent(new CustomEvent("gemello:voice-clone-done"));
}

interface Props {
  onOpen: () => void;
}

const VoiceCloneBanner = ({ onOpen }: Props) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      if (sessionStorage.getItem(SESSION_DISMISS_KEY) === "1") return;
      const pref = await loadPreference<VoiceCloneOnboardingPref>(PREF_KEYS.voiceClone);
      if (!cancelled) setVisible(!pref?.done);
    };
    void check();
    const hide = () => setVisible(false);
    window.addEventListener("gemello:voice-clone-done", hide);
    return () => {
      cancelled = true;
      window.removeEventListener("gemello:voice-clone-done", hide);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="relative rounded-2xl border border-primary/30 bg-primary/10 p-4 flex items-center gap-3">
      <div className="w-11 h-11 rounded-xl bg-gradient-primary flex items-center justify-center flex-shrink-0">
        <Mic className="h-5 w-5 text-primary-foreground" />
      </div>
      <button onClick={onOpen} className="flex-1 text-left min-w-0">
        <p className="font-display font-bold text-sm">Clona la mia voce</p>
        <p className="text-xs text-muted-foreground leading-snug">
          Registra un breve campione: il tuo Gemello parlerà con la tua voce.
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
