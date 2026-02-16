import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import config from '@/config/voice-config.json';

interface VoiceClonePanelProps {
  sampleIds: string[];
}

const VoiceClonePanel = ({ sampleIds }: VoiceClonePanelProps) => {
  const enabled = config.features.voiceClone.enabled;

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <h3 className="font-display font-bold text-sm">🧬 Voice Clone (ElevenLabs)</h3>

      {!enabled ? (
        <p className="text-xs text-muted-foreground">
          ⚠️ Voice Clone è attualmente disabilitato. Attiva la funzione nella configurazione per utilizzarla.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Servono almeno 5 campioni vocali. Attualmente: {sampleIds.length} campioni.
        </p>
      )}

      <Button disabled size="sm" className="gap-2 opacity-50">
        <Copy className="h-4 w-4" />
        Clona voce
      </Button>
    </div>
  );
};

export default VoiceClonePanel;
