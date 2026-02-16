import { useVoiceClone } from '@/hooks/useVoiceClone';
import { Button } from '@/components/ui/button';
import { Loader2, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface VoiceClonePanelProps {
  sampleIds: string[];
}

const VoiceClonePanel = ({ sampleIds }: VoiceClonePanelProps) => {
  const { voiceProfile, createVoiceProfile } = useVoiceClone();
  const [isCloning, setIsCloning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClone = async () => {
    if (sampleIds.length < 5) {
      toast.error('Servono almeno 5 campioni vocali');
      return;
    }
    setIsCloning(true);
    setError(null);
    try {
      // Download blobs from storage for each sample
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: samples } = await supabase
        .from('voice_samples')
        .select('file_path')
        .in('id', sampleIds);

      const blobs: Blob[] = [];
      for (const s of samples ?? []) {
        const { data } = await supabase.storage
          .from('voice-samples')
          .download(s.file_path);
        if (data) blobs.push(data);
      }

      await createVoiceProfile(blobs);
      toast.success('Voce clonata con successo!');
    } catch (e: any) {
      setError(e.message ?? 'Errore clonazione vocale');
      toast.error(e.message ?? 'Errore clonazione vocale');
    } finally {
      setIsCloning(false);
    }
  };

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <h3 className="font-display font-bold text-sm">🧬 Voice Clone (ElevenLabs)</h3>
      <p className="text-xs text-muted-foreground">
        Servono almeno 5 campioni vocali per clonare la voce. Attualmente: {sampleIds.length} campioni.
      </p>
      <Button onClick={handleClone} disabled={isCloning || sampleIds.length < 5} size="sm" className="gap-2">
        {isCloning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
        {isCloning ? 'Clonazione in corso...' : 'Clona voce'}
      </Button>
      {voiceProfile && (
        <p className="text-xs text-muted-foreground">
          ✅ Voice ID: <code className="bg-secondary px-1 rounded">{voiceProfile.voiceId ?? voiceProfile}</code>
        </p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default VoiceClonePanel;
