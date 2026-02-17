import Transcriber from '@/components/Transcriber';
import TTSPlayer from '@/components/TTSPlayer';
import VoiceClonePanel from '@/components/VoiceClonePanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mic, Volume2, Copy } from 'lucide-react';

const VoiceSuiteDashboard = () => {
  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold">🎙️ VoiceSuite</h2>
        <p className="text-xs text-muted-foreground">
          STT locale (Whisper) · TTS locale (Kokoro) · Voice Clone (Web Audio)
        </p>
      </div>

      <Tabs defaultValue="stt" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="stt" className="gap-1 text-xs">
            <Mic className="h-3 w-3" />
            STT
          </TabsTrigger>
          <TabsTrigger value="tts" className="gap-1 text-xs">
            <Volume2 className="h-3 w-3" />
            TTS
          </TabsTrigger>
          <TabsTrigger value="clone" className="gap-1 text-xs">
            <Copy className="h-3 w-3" />
            Clone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stt" className="mt-4">
          <Transcriber />
        </TabsContent>

        <TabsContent value="tts" className="mt-4">
          <TTSPlayer />
        </TabsContent>

        <TabsContent value="clone" className="mt-4">
          <VoiceClonePanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default VoiceSuiteDashboard;
