import Transcriber from '@/components/Transcriber';
import TTSPlayer from '@/components/TTSPlayer';
import VoiceClonePanel from '@/components/VoiceClonePanel';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mic, Volume2, Copy } from 'lucide-react';

const VoiceSuiteDashboard = () => {
  const [sampleIds, setSampleIds] = useState<string[]>([]);

  useEffect(() => {
    const fetchSamples = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('voice_samples')
        .select('id')
        .eq('user_id', user.id);
      if (data) setSampleIds(data.map((s) => s.id));
    };
    fetchSamples();
  }, []);

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold">🎙️ VoiceSuite</h2>
        <p className="text-xs text-muted-foreground">
          STT locale (Whisper) · TTS locale (Kokoro) · Voice Clone (ElevenLabs)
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
          <VoiceClonePanel sampleIds={sampleIds} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default VoiceSuiteDashboard;
