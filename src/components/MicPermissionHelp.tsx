import { useState } from "react";
import { MicOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MIC_UNBLOCK_INSTRUCTIONS } from "@/lib/microphonePermission";

interface Props {
  /** Callback per riprovare l'accesso al microfono dopo lo sblocco. */
  onRetry?: () => void;
}

/**
 * Pannello mostrato quando l'utente ha bloccato il microfono per errore:
 * spiega come riattivarlo su browser, iOS e Android e offre un pulsante "Riprova".
 */
const MicPermissionHelp = ({ onRetry }: Props) => {
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
      <div className="flex items-center gap-2 text-amber-400">
        <MicOff className="h-4 w-4 flex-shrink-0" />
        <p className="text-sm font-bold">Microfono bloccato</p>
      </div>
      <p className="text-xs text-muted-foreground leading-snug">
        Hai negato l'accesso al microfono. Nessun problema: riattivalo così e poi tocca
        "Riprova".
      </p>
      <ul className="space-y-2">
        {MIC_UNBLOCK_INSTRUCTIONS.map((item) => (
          <li key={item.platform} className="text-xs leading-snug">
            <span className="font-semibold text-foreground">{item.platform}:</span>{" "}
            <span className="text-muted-foreground">{item.steps}</span>
          </li>
        ))}
      </ul>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          onClick={retry}
          disabled={retrying}
          className="w-full gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} />
          {retrying ? "Verifica in corso…" : "Riprova ora"}
        </Button>
      )}
    </div>
  );
};

export default MicPermissionHelp;
