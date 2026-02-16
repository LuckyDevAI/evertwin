import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { Button } from '@/components/ui/button';
import { Mic, Square } from 'lucide-react';

interface RecorderProps {
  onRecordingComplete: (blob: Blob) => void;
}

const Recorder = ({ onRecordingComplete }: RecorderProps) => {
  const { recording, audioBlob, start, stop } = useAudioRecorder();

  const handleStop = () => {
    stop();
    // audioBlob is set async via onstop, so we use effect-like approach
    setTimeout(() => {
      if (audioBlob) onRecordingComplete(audioBlob);
    }, 100);
  };

  return (
    <div className="flex items-center gap-3">
      {!recording ? (
        <Button onClick={start} variant="outline" size="sm" className="gap-2">
          <Mic className="h-4 w-4" />
          Registra
        </Button>
      ) : (
        <Button onClick={handleStop} variant="default" size="sm" className="gap-2">
          <Square className="h-3 w-3" />
          Stop
        </Button>
      )}
    </div>
  );
};

export default Recorder;
