import { lazy, Suspense } from 'react';
import Transcriber from '@/components/Transcriber';
import TTSPlayer from '@/components/TTSPlayer';
import VoiceClonePanel from '@/components/VoiceClonePanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mic, Volume2, Copy, AudioLines, Upload, SlidersHorizontal } from 'lucide-react';

const STTAgent = lazy(() => import('@/components/STTAgent'));
const VoiceSamplesUploader = lazy(() => import('@/components/VoiceSamplesUploader'));
const VoiceStudio = lazy(() => import('@/components/VoiceStudio'));

const LazyFallback = () => (
  <div className="flex items-center justify-center py-8">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const VoiceSuiteDashboard = () => {
  const sub = new URLSearchParams(window.location.search).get("sub");
  const defaultTab = ["stt", "tts", "studio", "clone", "agent", "samples"].includes(sub || "")
    ? (sub as string)
    : "stt";

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold">🎙️ VoiceSuite</h2>
        <p className="text-xs text-muted-foreground">
          STT · TTS · Studio · Clona la mia voce · Agent · Campioni Vocali
        </p>
      </div>

      <Tabs defaultValue={defaultTab} className="w-full">

        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="stt" className="gap-1 text-xs">
            <Mic className="h-3 w-3" />
            STT
          </TabsTrigger>
          <TabsTrigger value="tts" className="gap-1 text-xs">
            <Volume2 className="h-3 w-3" />
            TTS
          </TabsTrigger>
          <TabsTrigger value="studio" className="gap-1 text-xs">
            <SlidersHorizontal className="h-3 w-3" />
            Studio
          </TabsTrigger>
          <TabsTrigger value="clone" className="gap-1 text-xs">
            <Copy className="h-3 w-3" />
            Clona la mia voce
          </TabsTrigger>

          <TabsTrigger value="agent" className="gap-1 text-xs">
            <AudioLines className="h-3 w-3" />
            Agent
          </TabsTrigger>
          <TabsTrigger value="samples" className="gap-1 text-xs">
            <Upload className="h-3 w-3" />
            Voce
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stt" className="mt-4">
          <Transcriber />
        </TabsContent>

        <TabsContent value="tts" className="mt-4">
          <TTSPlayer />
        </TabsContent>

        <TabsContent value="studio" className="mt-4">
          <Suspense fallback={<LazyFallback />}>
            <VoiceStudio />
          </Suspense>
        </TabsContent>

        <TabsContent value="clone" className="mt-4">
          <VoiceClonePanel />
        </TabsContent>

        <TabsContent value="agent" className="mt-4">
          <Suspense fallback={<LazyFallback />}>
            <STTAgent />
          </Suspense>
        </TabsContent>

        <TabsContent value="samples" className="mt-4">
          <Suspense fallback={<LazyFallback />}>
            <VoiceSamplesUploader />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default VoiceSuiteDashboard;
