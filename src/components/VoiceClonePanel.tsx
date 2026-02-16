import { useVoiceClone } from '@/hooks/useVoiceClone';
import { Button } from '@/components/ui/button';
import { Loader2, Copy } from 'lucide-react';
import { toast } from 'sonner';

interface VoiceClonePanelProps {
  sampleIds: string[];
}

const VoiceClonePanel = ({ sampleIds }: VoiceClonePanelProps) => {
  const { cloneVoice, isCloning, error, voiceId } = useVoiceClone();

  const handleClone = async () => {
    const id = await cloneVoice(sampleIds);
    if (id) {
      toast.success('Voce clonata con successo!');
    } else if (error) {
      toast.error(error);
    }
  };

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <h3 className="font-display font-bold text-sm">🧬 Voice Clone (ElevenLabs)</h3>

      <p className="text-xs text-muted-foreground">
        Servono almeno 5 campioni vocali per clonare la voce. Attualmente: {sampleIds.length} campioni.
      </p>

      <Button
        onClick={handleClone}
        disabled={isCloning || sampleIds.length < 5}
        size="sm"
        className="gap-2"
      >
        {isCloning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
        {isCloning ? 'Clonazione in corso...' : 'Clona voce'}
      </Button>

      {voiceId && (
        <p className="text-xs text-muted-foreground">
          ✅ Voice ID: <code className="bg-secondary px-1 rounded">{voiceId}</code>
        </p>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default VoiceClonePanel;
