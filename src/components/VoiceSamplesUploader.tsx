import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { 
  Mic,
  Upload, 
  Trash2, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  Play,
  Pause,
  Volume2,
  Info,
  FileText,
  Copy,
  ChevronDown
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { findLatestTrainedSample } from "@/lib/voiceTraining";
import AudioVisualizer from "@/components/AudioVisualizer";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

// Reading scripts for voice cloning (~3 minutes each)
const READING_SCRIPTS = [
  {
    id: "personal",
    title: "Le mie estati",
    description: "Testo personale di Luca, narrativo e caldo",
    content: `Ciao, mi chiamo Luca e questa è la mia voce. Oggi voglio raccontarvi qualcosa di speciale.

Quando ero bambino, passavo le estati nella campagna di casa nostra. Ricordo il profumo del pane appena sfornato che si diffondeva per tutta la casa già dalle prime ore del mattino. Mia madre si alzava sempre all'alba per prepararlo, e io la guardavo affascinato impastare la farina con le sue mani esperte.

Il giardino era il mio regno. C'erano alberi di mele, ciliegie e un grande noce sotto il quale mi rifugiavo nelle giornate più calde. Leggevo libri di avventura e sognavo di esplorare terre lontane. A volte mi addormentavo con il libro aperto sul petto, cullato dal canto delle cicale.

La sera, tutta la famiglia si riuniva intorno al grande tavolo di legno. Si parlava del più e del meno, si rideva, ci si raccontava storie. Mio nonno aveva sempre qualche aneddoto da condividere, episodi della sua gioventù che sembravano usciti da un film d'altri tempi.

Ho imparato tanto in quelle estati. Ho imparato che la felicità sta nelle piccole cose: una passeggiata al tramonto, il sapore di un pomodoro appena colto dall'orto, il suono delle risate condivise. Ho imparato che il tempo passato con le persone che amiamo è il tesoro più prezioso che abbiamo.

Ora che sono adulto, cerco di portare con me questi insegnamenti. Ogni volta che sento il profumo del pane, ogni volta che vedo un vecchio noce, i ricordi tornano vividi. E mi ricordano chi sono e da dove vengo.

La memoria è un dono straordinario. Ci permette di rivivere momenti speciali, di tenere vicine le persone che non ci sono più, di tramandare storie e tradizioni. Per questo ho deciso di preservare la mia voce, i miei ricordi, le mie emozioni. Perché un giorno, qualcuno potrà ascoltare queste parole e sentirsi vicino a me.

Grazie per aver ascoltato la mia storia. Spero che anche voi abbiate ricordi preziosi da custodire e condividere.`
  },
  {
    id: "modern",
    title: "Tecnologia e vita quotidiana",
    description: "Testo moderno ricco di termini tecnici e anglicismi",
    content: `Buongiorno a tutti, oggi vi parlo di come la tecnologia ha trasformato la nostra vita quotidiana.

Ogni mattina, la prima cosa che faccio è controllare le notifiche sul mio smartphone. Apro l'app del meteo per vedere le previsioni, poi do un'occhiata ai social network: Instagram, LinkedIn, TikTok. Il feed è pieno di contenuti interessanti: tutorial, podcast, video in streaming.

Il mio workflow quotidiano inizia con una video call su Zoom o Microsoft Teams. Condividiamo lo schermo, facciamo brainstorming, usiamo tool collaborativi come Notion e Trello. Il project management è diventato tutto digitale. Salviamo i file sul cloud, facciamo backup automatici, e tutto è sincronizzato in real time.

Dopo il meeting, controllo le email e rispondo ai messaggi su Slack. Uso ChatGPT e altri strumenti di intelligenza artificiale per velocizzare il mio lavoro. Il machine learning sta rivoluzionando ogni settore: dal marketing all'healthcare, dalla fintech all'e-commerce.

A pranzo ordino spesso con le app di food delivery: Deliveroo, Glovo, Just Eat. Pago con Apple Pay o Google Pay, tutto contactless. Nel pomeriggio, se ho bisogno di concentrazione, metto le cuffie bluetooth e ascolto una playlist lo-fi su Spotify.

La sera mi rilasso guardando serie TV in streaming su Netflix o Amazon Prime. A volte faccio gaming online con gli amici, usando Discord per comunicare. L'home entertainment è completamente cambiato rispetto a qualche anno fa.

Per restare in forma uso app di fitness tracking e smartwatch che monitorano i miei step, le calorie e la qualità del sonno. Ho anche dispositivi smart home: Alexa, luci wireless, termostato intelligente. L'Internet of Things rende tutto più comodo.

La cybersecurity è fondamentale: uso password manager, autenticazione a due fattori, e VPN quando navigo su reti pubbliche. I data breach sono sempre più frequenti, quindi è importante proteggere la propria privacy online.

Il futuro è già qui: blockchain, criptovalute, realtà virtuale, metaverso. La digital transformation non si ferma. Dobbiamo restare aggiornati, fare upskilling continuo, essere lifelong learners.

Grazie per aver seguito questo overview del mondo tech. Stay tuned per altri contenuti!`
  }
];


interface VoiceSample {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  duration_seconds: number | null;
  status: string;
  created_at: string;
}

const VoiceSamplesUploader = () => {
  const [samples, setSamples] = useState<VoiceSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioElements, setAudioElements] = useState<Map<string, HTMLAudioElement>>(new Map());
  const [scriptOpen, setScriptOpen] = useState(true);
  const [selectedScriptId, setSelectedScriptId] = useState(READING_SCRIPTS[0].id);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const selectedScript = READING_SCRIPTS.find(s => s.id === selectedScriptId) || READING_SCRIPTS[0];

  const copyScript = () => {
    navigator.clipboard.writeText(selectedScript.content);
    toast.success("Testo copiato negli appunti!");
  };

  useEffect(() => {
    loadSamples();
  }, []);

  const loadSamples = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("voice_samples")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSamples(data || []);
    } catch (error) {
      console.error("Error loading samples:", error);
      toast.error("Errore nel caricamento dei campioni");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const validTypes = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/m4a", "audio/x-m4a"];
    const maxSize = 10 * 1024 * 1024; // 10MB

    setUploading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      for (const file of Array.from(files)) {
        if (!validTypes.includes(file.type) && !file.name.endsWith('.mp3') && !file.name.endsWith('.wav') && !file.name.endsWith('.m4a')) {
          toast.error(`${file.name}: formato non supportato. Usa MP3, WAV o M4A`);
          continue;
        }

        if (file.size > maxSize) {
          toast.error(`${file.name}: file troppo grande (max 10MB)`);
          continue;
        }

        const fileExt = file.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        // Upload to storage
        const { error: uploadError } = await supabase.storage
          .from("voice-samples")
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Save to database
        const { error: dbError } = await supabase.from("voice_samples").insert({
          user_id: user.id,
          file_name: file.name,
          file_path: fileName,
          file_type: file.type || `audio/${fileExt}`,
          status: "pending",
        });

        if (dbError) throw dbError;
      }

      toast.success("Campioni caricati!");
      await loadSamples();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error("Errore durante il caricamento");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (sample: VoiceSample) => {
    try {
      // Delete from storage
      await supabase.storage.from("voice-samples").remove([sample.file_path]);

      // Delete from database
      const { error } = await supabase
        .from("voice_samples")
        .delete()
        .eq("id", sample.id);

      if (error) throw error;

      setSamples(samples.filter(s => s.id !== sample.id));
      toast.success("Campione eliminato");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const handlePlay = async (sample: VoiceSample) => {
    try {
      // Stop currently playing
      if (playingId) {
        const currentAudio = audioElements.get(playingId);
        if (currentAudio) {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        }
      }

      if (playingId === sample.id) {
        setPlayingId(null);
        return;
      }

      // Get signed URL
      const { data } = await supabase.storage
        .from("voice-samples")
        .createSignedUrl(sample.file_path, 300);

      if (!data?.signedUrl) {
        toast.error("Impossibile riprodurre");
        return;
      }

      const audio = new Audio(data.signedUrl);
      audio.onended = () => setPlayingId(null);
      audio.play();

      setAudioElements(new Map(audioElements.set(sample.id, audio)));
      setPlayingId(sample.id);
    } catch (error) {
      console.error("Play error:", error);
      toast.error("Errore nella riproduzione");
    }
  };

  const handleCloneVoice = async () => {
    if (samples.length === 0) {
      toast.error("Carica almeno un campione vocale");
      return;
    }

    setCloning(true);
    try {
      const response = await supabase.functions.invoke("clone-voice", {
        body: { sampleIds: samples.map(s => s.id) },
      });

      if (response.error) throw response.error;

      const engines = response.data?.engines ?? {};
      const ready = [engines.elevenlabs && "ElevenLabs", engines.modal && "Modal", engines.fish && "Fish Audio"].filter(Boolean).join(", ");
      toast.success(`Voce addestrata: ${ready || "Modal"}`);
      if (!engines.elevenlabs) toast.warning("ElevenLabs non ha accettato la nuova registrazione: resta attiva la voce clonata precedente, se presente.");
      await loadSamples();
    } catch (error: any) {
      console.error("Clone error:", error);
      toast.error("Errore nella clonazione della voce");
    } finally {
      setCloning(false);
    }
  };

  // Recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } 
      });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size < 1000) {
          toast.error("Registrazione troppo breve");
          return;
        }

        // Upload recorded audio
        setUploading(true);
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error("Non autenticato");

          const fileName = `${user.id}/${Date.now()}-recording.webm`;
          const { error: uploadError } = await supabase.storage
            .from("voice-samples")
            .upload(fileName, blob);
          if (uploadError) throw uploadError;

          const { error: dbError } = await supabase.from("voice_samples").insert({
            user_id: user.id,
            file_name: `Registrazione ${new Date().toLocaleTimeString('it-IT')}`,
            file_path: fileName,
            file_type: "audio/webm",
            duration_seconds: recordingTime,
            status: "pending",
          });
          if (dbError) throw dbError;

          toast.success("Registrazione salvata!");
          await loadSamples();
        } catch (error) {
          console.error("Error saving recording:", error);
          toast.error("Errore nel salvataggio della registrazione");
        } finally {
          setUploading(false);
        }

        setRecordingTime(0);
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Microphone error:", error);
      toast.error("Impossibile accedere al microfono. Controlla i permessi.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    streamRef.current = null;
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const formatRecordingTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ready":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin text-amber-500" />;
      case "error":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Volume2 className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const totalDuration = samples.reduce((acc, s) => acc + (s.duration_seconds || 30), 0);
  const minDuration = 60; // 1 minute minimum for voice cloning
  const progress = Math.min((totalDuration / minDuration) * 100, 100);
  const latestTrainedSample = findLatestTrainedSample(samples);
  const hasSavedVoice = Boolean(latestTrainedSample);
  const savedVoiceDate = latestTrainedSample
    ? new Intl.DateTimeFormat("it-IT", { dateStyle: "long" }).format(new Date(latestTrainedSample.created_at))
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center">
          <Mic className="h-8 w-8 text-primary" />
        </div>
        <h2 className="font-display text-2xl font-bold">Addestrami</h2>
        <p className="text-sm text-muted-foreground">
          Leggi ad alta voce uno dei due testi e registra: il tuo gemello digitale imparerà a parlare con la tua voce.
        </p>
      </div>

      {latestTrainedSample && (
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle className="h-6 w-6 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="font-semibold text-primary">Voce memorizzata nel tuo account</p>
              <p className="text-sm text-muted-foreground mt-1">
                Salvata il {savedVoiceDate}. La ritrovi quando accedi da un altro dispositivo.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full min-h-11"
            onClick={() => handlePlay(latestTrainedSample)}
          >
            {playingId === latestTrainedSample.id ? (
              <Pause className="h-4 w-4 mr-2" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            {playingId === latestTrainedSample.id ? "Interrompi riascolto" : "Ascolta il campione salvato"}
          </Button>
        </div>
      )}

      {/* Tips */}
      <div className="p-4 rounded-lg bg-secondary/50 border border-border">
        <div className="flex gap-3">
          <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-sm space-y-2">
            <p className="font-medium">Suggerimenti per campioni ottimali:</p>
            <ul className="text-muted-foreground space-y-1">
              <li>• Registra in ambiente silenzioso, senza eco</li>
              <li>• Parla con tono naturale e chiaro</li>
              <li>• Carica almeno 1-3 minuti di audio totali</li>
            </ul>
            
            {/* Format recommendations */}
            <div className="pt-2 border-t border-border/50 mt-2">
              <p className="font-medium text-foreground mb-1">Formati consigliati:</p>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary rounded-full font-medium">Consigliato</span>
                  <span><strong>MP3</strong> – 192kbps o superiore</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded-full font-medium">Buono</span>
                  <span><strong>WAV</strong> – Qualità massima, nessuna compressione</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded-full font-medium">Buono</span>
                  <span><strong>M4A</strong> – Ottima qualità, file compatti</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reading Scripts */}
      <Collapsible open={scriptOpen} onOpenChange={setScriptOpen}>
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <CollapsibleTrigger asChild>
            <button className="w-full p-4 flex items-center justify-between hover:bg-secondary/50 transition-colors">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-primary" />
                <div className="text-left">
                  <p className="font-medium text-sm">Testi da leggere (~3 minuti)</p>
                  <p className="text-xs text-muted-foreground">Scegli un testo per un campione vocale ottimale</p>
                </div>
              </div>
            <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform duration-300 ${scriptOpen ? "rotate-180" : ""}`} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-4 pb-4 space-y-4">
              {/* Script selector tabs */}
              <div className="flex gap-2">
                {READING_SCRIPTS.map((script) => (
                  <button
                    key={script.id}
                    onClick={() => setSelectedScriptId(script.id)}
                    className={`flex-1 p-3 rounded-lg border text-left transition-all ${
                      selectedScriptId === script.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <p className={`text-sm font-medium ${selectedScriptId === script.id ? "text-primary" : ""}`}>
                      {script.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{script.description}</p>
                  </button>
                ))}
              </div>

              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyScript}
                  className="text-xs"
                >
                  <Copy className="h-3 w-3 mr-1.5" />
                  Copia testo
                </Button>
              </div>
              <div className="p-4 rounded-lg bg-secondary/50 max-h-64 overflow-y-auto scrollbar-hide">
                <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {selectedScript.content}
                </p>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                💡 Per risultati ottimali, registra <strong>entrambi</strong> i testi con tono naturale e rilassato
              </p>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>

      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Durata totale campioni</span>
          <span className="font-medium">
            {Math.floor(totalDuration / 60)}:{(totalDuration % 60).toString().padStart(2, '0')} / 1:00 min
          </span>
        </div>
        <Progress value={progress} className="h-2" />
        {progress < 100 && (
          <p className="text-xs text-amber-500">
            Carica altri campioni per raggiungere il minimo consigliato
          </p>
        )}
      </div>

      {/* Upload area */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Record button */}
        {isRecording ? (
          <button
            onClick={stopRecording}
            className="p-6 rounded-lg border-2 border-destructive bg-destructive/10 flex flex-col items-center gap-3 transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-destructive flex items-center justify-center animate-pulse">
              <div className="w-4 h-4 rounded-sm bg-destructive-foreground" />
            </div>
            <AudioVisualizer stream={streamRef.current} isActive={isRecording} height={60} />
            <span className="text-sm font-medium text-destructive">Registrazione in corso</span>
            <span className="text-2xl font-bold tabular-nums">{formatRecordingTime(recordingTime)}</span>
            <span className="text-xs text-muted-foreground">Tocca per fermare</span>
          </button>
        ) : (
          <button
            onClick={startRecording}
            disabled={uploading}
            className="p-6 rounded-lg border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 hover:bg-primary/10 flex flex-col items-center gap-3 transition-all cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <Mic className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Registra adesso</span>
            <span className="text-xs text-muted-foreground">
              Usa il microfono del dispositivo
            </span>
          </button>
        )}

        {/* File upload */}
        <div className="p-6 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors">
          <label className="cursor-pointer flex flex-col items-center gap-3 h-full justify-center">
            <Upload className="h-10 w-10 text-muted-foreground" />
            <span className="text-sm font-medium">
              Carica file audio
            </span>
            <span className="text-xs text-muted-foreground">
              MP3, WAV, M4A • Max 10MB
            </span>
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.m4a"
              multiple
              onChange={handleUpload}
              className="hidden"
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      {uploading && (
        <div className="flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Caricamento in corso...</span>
        </div>
      )}

      {/* Samples list */}
      {samples.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Campioni caricati ({samples.length})</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-hide">
            {samples.map((sample) => (
              <div
                key={sample.id}
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {getStatusIcon(sample.status)}
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">
                      {sample.file_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {sample.duration_seconds 
                        ? `${Math.floor(sample.duration_seconds / 60)}:${(sample.duration_seconds % 60).toString().padStart(2, '0')}`
                        : "~30s"
                      }
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handlePlay(sample)}
                  >
                    {playingId === sample.id ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(sample)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <ContentPrivacyMenu
                    contentId={sample.id}
                    onDelete={() => handleDelete(sample)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clone button */}
      {samples.length > 0 && (
        <Button 
          onClick={handleCloneVoice} 
          disabled={cloning || progress < 50}
          variant="glow"
          className="w-full"
        >
          {cloning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Addestramento in corso...
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 mr-2" />
              {hasSavedVoice ? "Riaddestrami" : "Addestrami"}
            </>
          )}
        </Button>
      )}
    </div>
  );
};

export default VoiceSamplesUploader;
