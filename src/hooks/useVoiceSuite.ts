import { useVoiceConfig } from '@/hooks/useVoiceConfig';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useVoiceClone } from '@/hooks/useVoiceClone';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

export function useVoiceSuite() {
  const config = useVoiceConfig();
  const stt = useSpeechToText();
  const tts = useTextToSpeech();
  const clone = useVoiceClone();
  const recorder = useAudioRecorder({ sampleRate: config.audio.sampleRate });

  return {
    config,
    stt,
    tts,
    clone,
    recorder,
  };
}
