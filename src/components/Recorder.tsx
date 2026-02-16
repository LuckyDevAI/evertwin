import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Square } from 'lucide-react';

interface RecorderProps {
  onRecordingComplete: (audio: Float32Array) => void;
}

const Recorder = ({ onRecordingComplete }: RecorderProps) => {
  const { isRecording, duration, start, stop, cancel } = useAudioRecorder({
    sampleRate: 16000,
  });

  const handleStop = () => {
    const audio = stop();
    onRecordingComplete(audio);
  };

  const formatDuration = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-3">
      {!isRecording ? (
        <Button onClick={start} variant="outline" size="sm" className="gap-2">
          <Mic className="h-4 w-4" />
          Registra
        </Button>
      ) : (
        <>
          <span className="text-sm font-mono text-destructive animate-pulse">
            ● {formatDuration(duration)}
          </span>
          <Button onClick={handleStop} variant="default" size="sm" className="gap-2">
            <Square className="h-3 w-3" />
            Stop
          </Button>
          <Button onClick={cancel} variant="ghost" size="sm">
            <MicOff className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  );
};

export default Recorder;
