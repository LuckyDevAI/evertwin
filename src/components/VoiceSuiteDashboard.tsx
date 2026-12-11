import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Transcriber from '@/components/Transcriber';
import TTSPlayer from '@/components/TTSPlayer';
import VoiceClonePanel from '@/components/VoiceClonePanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mic, Volume2, AudioLines, SlidersHorizontal, Copy, Sparkles } from 'lucide-react';

const STTAgent = lazy(() => import('@/components/STTAgent'));
const VoiceSamplesUploader = lazy(() => import('@/components/VoiceSamplesUploader'));
const VoiceStudio = lazy(() => import('@/components/VoiceStudio'));

const LazyFallback = () => (
  <div className="flex items-center justify-center py-8">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const VoiceSuiteDashboard = () => {
  const [searchParams] = useSearchParams();
  const sub = searchParams.get("sub");
  const defaultTab = ["stt", "tts", "studio", "clone", "agent", "samples"].includes(sub || "")
    ? (sub as string)
    : "stt";
  const [activeTab, setActiveTab] = useState(defaultTab);

  // Reagisce ai deep link (es. banner "Addestro il mio Gemello") anche
  // quando il componente è già montato.
  useEffect(() => {
    if (sub && ["stt", "tts", "studio", "clone", "agent", "samples"].includes(sub)) {
      setActiveTab(sub);
    }
  }, [sub]);

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold">🎙️ VoiceSuite</h2>
        <p className="text-xs text-muted-foreground">
          STT · TTS · Studio · Agent · Addestra con la tua voce
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">

        <TabsList className="grid w-full grid-cols-5">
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
          <TabsTrigger value="agent" className="gap-1 text-xs">
            <AudioLines className="h-3 w-3" />
            Agent
          </TabsTrigger>
          <TabsTrigger value="samples" className="gap-1 text-xs">
            <Mic className="h-3 w-3" />
            Addestra
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stt" className="mt-4">
          <Transcriber />
        </TabsContent>

        <TabsContent value="tts" className="mt-4">
          <TTSPlayer />
        </TabsContent>

        <TabsContent value="studio" className="mt-4 space-y-4">
          <Suspense fallback={<LazyFallback />}>
            <VoiceStudio />
          </Suspense>
          <button
            onClick={() => setActiveTab("clone")}
            className="w-full text-left rounded-2xl border border-primary/30 bg-primary/10 p-4 flex items-center gap-3 hover:bg-primary/15 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-sm">Addestro il mio Gemello clonando la mia voce</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Crea una copia digitale della tua voce per far parlare il tuo gemello come te.
              </p>
            </div>
            <Copy className="h-4 w-4 text-primary flex-shrink-0" />
          </button>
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
