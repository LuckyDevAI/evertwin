import { useState } from 'react';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import Recorder from '@/components/Recorder';
import { Button } from '@/components/ui/button';
import { Loader2, Download } from 'lucide-react';

const Transcriber = () => {
  const { transcribe, isModelLoaded, isLoading, loadModel, error } = useSpeechToText();
  const [transcript, setTranscript] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);

  const handleRecording = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const arrayBuffer = await blob.arrayBuffer();
      const audioCtx = new AudioContext({ sampleRate: 16000 });
      const decoded = await audioCtx.decodeAudioData(arrayBuffer);
      const pcm = decoded.getChannelData(0);
      await audioCtx.close();

      const text = await transcribe(pcm);
      setTranscript(text);
    } catch {
      setTranscript('Errore nella trascrizione');
    } finally {
      setIsTranscribing(false);
    }
  };

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-sm">🎤 Speech-to-Text (Whisper)</h3>
        {!isModelLoaded && (
          <Button onClick={loadModel} disabled={isLoading} variant="outline" size="sm" className="gap-2">
            {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            {isLoading ? 'Caricamento...' : 'Carica modello'}
          </Button>
        )}
        {isModelLoaded && (
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">✅ Pronto</span>
        )}
      </div>

      <Recorder onRecordingComplete={handleRecording} />

      {isTranscribing && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Trascrizione in corso...
        </div>
      )}

      {transcript && (
        <div className="p-3 rounded-lg bg-secondary/50 text-sm">
          <p className="text-foreground">{transcript}</p>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default Transcriber;
