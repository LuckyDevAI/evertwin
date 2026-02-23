import { useState, useRef, useCallback, useEffect, lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { 
  Cpu, Download, Trash2, MessageSquare, Send, Loader2, 
  WifiOff, CheckCircle, AlertCircle, RefreshCw, Bot, Mic, MicOff, Key, Eye, EyeOff, Cloud
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";

const LmStudioChat = lazy(() => import("./LmStudioChat"));
const Qwen3Chat = lazy(() => import("./Qwen3Chat"));

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ModelInfo {
  id: string;
  name: string;
  size: string;
  description: string;
}

const AVAILABLE_MODELS: ModelInfo[] = [
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    name: "Llama 3.2 1B",
    size: "~700 MB",
    description: "Modello Meta compatto, ottime capacità di ragionamento",
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    name: "Phi 3.5 Mini",
    size: "~2.2 GB",
    description: "Modello Microsoft avanzato, eccellente qualità",
  },
];

type EngineStatus = "idle" | "loading" | "ready" | "error" | "chatting" | "zai-ready";

const LocalAIManager = () => {
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [selectedModelId, setSelectedModelId] = useState(AVAILABLE_MODELS[0].id);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMessage, setLoadMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cachedModels, setCachedModels] = useState<Set<string>>(new Set());
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [zaiApiKey, setZaiApiKey] = useState(() => localStorage.getItem("zai_api_key") || "");
  const [showLmStudioChat, setShowLmStudioChat] = useState(false);
  const [showZaiKey, setShowZaiKey] = useState(false);
  const [showQwen3Chat, setShowQwen3Chat] = useState(false);
  const engineRef = useRef<any>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();

  // Check which models are cached in the browser
  useEffect(() => {
    const checkCachedModels = async () => {
      if (!('caches' in window)) return;
      try {
        const cacheNames = await caches.keys();
        const found = new Set<string>();
        for (const model of AVAILABLE_MODELS) {
          const isCached = cacheNames.some(name => 
            name.toLowerCase().includes(model.id.toLowerCase().replace(/-/g, '').replace(/_/g, ''))
            || name.toLowerCase().includes(model.id.toLowerCase())
          );
          if (isCached) found.add(model.id);
        }
        // Also check by looking inside webllm cache entries
        for (const cacheName of cacheNames) {
          if (cacheName.includes('webllm') || cacheName.includes('mlc') || cacheName.includes('model')) {
            const cache = await caches.open(cacheName);
            const keys = await cache.keys();
            for (const model of AVAILABLE_MODELS) {
              if (keys.some(k => k.url.includes(model.id))) {
                found.add(model.id);
              }
            }
          }
        }
        setCachedModels(found);
      } catch { /* ignore */ }
    };
    checkCachedModels();
  }, [status]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const checkWebGPU = useCallback(async (): Promise<boolean> => {
    if (!navigator.gpu) {
      setErrorMsg("Il tuo browser non supporta WebGPU. Usa Chrome 113+ o Edge 113+.");
      return false;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        setErrorMsg("Nessun adattatore GPU trovato. Assicurati che la GPU sia abilitata.");
        return false;
      }
      return true;
    } catch {
      setErrorMsg("Errore nell'accesso alla GPU.");
      return false;
    }
  }, []);

  const loadModel = useCallback(async () => {
    setErrorMsg(null);
    const gpuReady = await checkWebGPU();
    if (!gpuReady) {
      setStatus("error");
      return;
    }

    setStatus("loading");
    setLoadProgress(0);
    setLoadMessage("Inizializzazione...");

    try {
      const webllm = await import("@mlc-ai/web-llm");
      
      const engine = await webllm.CreateMLCEngine(selectedModelId, {
        initProgressCallback: (report: any) => {
          setLoadProgress(Math.round(report.progress * 100));
          setLoadMessage(report.text || "Download in corso...");
        },
      });

      engineRef.current = engine;
      setStatus("ready");
      setMessages([]);
      toast({ title: "A.I. Locale pronta!", description: "Funziona anche senza Internet" });
    } catch (err: any) {
      console.error("Error loading model:", err);
      setErrorMsg(err.message || "Errore nel caricamento del modello");
      setStatus("error");
    }
  }, [selectedModelId, checkWebGPU, toast]);

  const unloadModel = useCallback(async () => {
    if (engineRef.current) {
      try {
        await engineRef.current.unload();
      } catch { /* ignore */ }
      engineRef.current = null;
    }
    setStatus("idle");
    setMessages([]);
    setLoadProgress(0);
    toast({ title: "Modello scaricato dalla memoria" });
  }, [toast]);

  const sendMessage = useCallback(async () => {
    if (!inputText.trim() || !engineRef.current || isGenerating) return;

    const userMsg: ChatMessage = { role: "user", content: inputText.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setIsGenerating(true);

    try {
      const response = await engineRef.current.chat.completions.create({
        messages: [
          { 
            role: "system", 
            content: "Sei un assistente personale A.I. in italiano. Rispondi in modo utile, conciso e naturale. Sei un gemello digitale che aiuta l'utente nella vita quotidiana." 
          },
          ...newMessages,
        ],
        stream: true,
      });

      let assistantContent = "";
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

      for await (const chunk of response) {
        const delta = chunk.choices[0]?.delta?.content || "";
        assistantContent += delta;
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: assistantContent };
          return updated;
        });
      }
    } catch (err: any) {
      console.error("Generation error:", err);
      toast({ title: "Errore", description: "Errore nella generazione della risposta", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  }, [inputText, messages, isGenerating, toast]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (status === "zai-ready") {
        sendZaiMessage();
      } else {
        sendMessage();
      }
    }
  };

  const startZaiChat = useCallback(() => {
    if (!zaiApiKey) {
      sonnerToast.error("Inserisci la Z.AI API Key prima di avviare la chat");
      return;
    }
    setStatus("zai-ready");
    setMessages([]);
    setErrorMsg(null);
    toast({ title: "Z.AI Cloud pronta!", description: "Chat con GLM via Z.AI" });
  }, [zaiApiKey, toast]);

  const sendZaiMessage = useCallback(async () => {
    if (!inputText.trim() || isGenerating || !zaiApiKey) return;

    const userMsg: ChatMessage = { role: "user", content: inputText.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setIsGenerating(true);

    try {
      const ZAI_CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/zai-chat`;
      const resp = await fetch(ZAI_CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: newMessages,
          apiKey: zaiApiKey,
          model: "glm-4-flash-250414",
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Errore Z.AI" }));
        sonnerToast.error(err.error || "Errore Z.AI");
        setIsGenerating(false);
        return;
      }

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";
      let textBuffer = "";
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantContent += content;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "assistant", content: assistantContent };
                return updated;
              });
            }
          } catch { /* partial */ }
        }
      }
    } catch (err: any) {
      console.error("Z.AI chat error:", err);
      sonnerToast.error("Errore nella connessione a Z.AI");
    } finally {
      setIsGenerating(false);
    }
  }, [inputText, messages, isGenerating, zaiApiKey]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      const ref = recognitionRef.current;
      recognitionRef.current = null;
      ref?.stop();
      setIsRecording(false);
      // Stop audio analysis
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      audioContextRef.current = null;
      analyserRef.current = null;
      streamRef.current = null;
      setAudioLevel(0);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Microfono non supportato", description: "Il tuo browser non supporta il riconoscimento vocale", variant: "destructive" });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'it-IT';

    let finalTranscript = '';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setInputText((finalTranscript + interim).trim());
    };

    recognition.onend = () => {
      // Auto-restart if still recording (browser may stop unexpectedly)
      if (recognitionRef.current && isRecording) {
        try {
          recognition.start();
        } catch {
          setIsRecording(false);
        }
      } else {
        setIsRecording(false);
      }
    };
    recognition.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return; // Ignore non-critical errors
      setIsRecording(false);
      toast({ title: "Errore microfono", variant: "destructive" });
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);

    // Start audio level monitoring
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      streamRef.current = stream;
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setAudioLevel(Math.min(avg / 128, 1)); // Normalize 0-1
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();
    }).catch(() => { /* mic already granted via SpeechRecognition */ });
  }, [isRecording, toast]);

  const selectedModel = AVAILABLE_MODELS.find(m => m.id === selectedModelId) || AVAILABLE_MODELS[0];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary mb-3">
          <Cpu className="h-6 w-6 text-primary-foreground" />
        </div>
        <h3 className="font-display text-lg font-semibold">A.I. in Locale</h3>
        <p className="text-sm text-muted-foreground">
          Funziona anche senza connessione a Internet
        </p>
        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <WifiOff className="h-3 w-3" />
          <span>Nessun dato inviato al cloud • Modificabile e aggiornabile</span>
        </div>
      </div>

      {/* LM Studio */}
      <div className="p-3 rounded-lg border border-border bg-secondary/20 space-y-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">LM Studio</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Esegui modelli A.I. avanzati sul tuo PC con un'interfaccia grafica semplice. Supporta centinaia di modelli open-source.
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => window.open("https://lmstudio.ai/", "_blank")}
            variant="outline"
            className="flex-1 gap-2"
            size="sm"
          >
            <Download className="h-4 w-4" />
            Scarica LM Studio
          </Button>
          <Button
            onClick={() => setShowLmStudioChat(prev => !prev)}
            variant={showLmStudioChat ? "default" : "outline"}
            className="flex-1 gap-2"
            size="sm"
          >
            <MessageSquare className="h-4 w-4" />
            {showLmStudioChat ? "Chiudi Chat" : "Apri Chat"}
          </Button>
        </div>
        {showLmStudioChat && (
          <div className="mt-2">
            <Suspense fallback={<div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
              <LmStudioChat />
            </Suspense>
          </div>
        )}
      </div>

      {/* Qwen3 / Ollama */}
      <div className="p-3 rounded-lg border border-border bg-secondary/20 space-y-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Qwen3 · Ollama</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Esegui Qwen3 in locale via Ollama con "thinking mode" avanzato. Richiede Ollama installato sul PC.
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => window.open("https://ollama.com/", "_blank")}
            variant="outline"
            className="flex-1 gap-2"
            size="sm"
          >
            <Download className="h-4 w-4" />
            Scarica Ollama
          </Button>
          <Button
            onClick={() => setShowQwen3Chat(prev => !prev)}
            variant={showQwen3Chat ? "default" : "outline"}
            className="flex-1 gap-2"
            size="sm"
          >
            <MessageSquare className="h-4 w-4" />
            {showQwen3Chat ? "Chiudi Chat" : "Apri Chat"}
          </Button>
        </div>
        {showQwen3Chat && (
          <div className="mt-2">
            <Suspense fallback={<div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
              <Qwen3Chat />
            </Suspense>
          </div>
        )}
      </div>

      {/* Z.AI API Key */}
      <div className="p-3 rounded-lg border border-border bg-secondary/20 space-y-2">
        <div className="flex items-center gap-2">
          <Key className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Z.AI API Key</span>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              type={showZaiKey ? "text" : "password"}
              value={zaiApiKey}
              onChange={(e) => setZaiApiKey(e.target.value)}
              placeholder="Inserisci la tua Z.AI API Key..."
              className="pr-9 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowZaiKey(!showZaiKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showZaiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button
            onClick={() => {
              if (zaiApiKey.trim()) {
                localStorage.setItem("zai_api_key", zaiApiKey.trim());
                sonnerToast.success("API Key Z.AI salvata!");
              } else {
                localStorage.removeItem("zai_api_key");
                sonnerToast.info("API Key Z.AI rimossa");
              }
            }}
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            Salva
          </Button>
        </div>
        {zaiApiKey && (
          <div className="space-y-2">
            <p className="text-xs text-primary flex items-center gap-1">
              <CheckCircle className="h-3 w-3" /> Key salvata localmente
            </p>
            {(status === "idle" || status === "error") && (
              <Button onClick={startZaiChat} variant="outline" className="w-full gap-2" size="sm">
                <Cloud className="h-4 w-4" />
                Avvia Chat Z.AI Cloud (GLM-4 Flash)
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Status + Model Select (when idle or error) */}
      {(status === "idle" || status === "error") && (
        <div className="space-y-4">
          {/* Model selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Scegli modello A.I.</label>
            <div className="grid gap-2">
              {[...AVAILABLE_MODELS].sort((a, b) => {
                const aCached = cachedModels.has(a.id) ? 1 : 0;
                const bCached = cachedModels.has(b.id) ? 1 : 0;
                return bCached - aCached;
              }).map((model) => (
                <div key={model.id} className="space-y-2">
                  <button
                    onClick={() => setSelectedModelId(model.id)}
                    className={`w-full p-3 rounded-lg border text-left transition-all ${
                      selectedModelId === model.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50 bg-secondary/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{model.name}</span>
                        {cachedModels.has(model.id) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold">
                            <CheckCircle className="h-2.5 w-2.5" />
                            Scaricato
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{model.size}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{model.description}</p>
                  </button>

                  {/* Show chat + mic for cached & selected model */}
                  {cachedModels.has(model.id) && selectedModelId === model.id && (
                    <div className="space-y-2 pl-2 pr-2">
                      <Button
                        onClick={() => {
                          setSelectedModelId(model.id);
                          loadModel();
                        }}
                        className="w-full"
                        size="sm"
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Avvia Chat con {model.name}
                      </Button>
                      <div className="flex gap-2">
                        <div className="relative shrink-0">
                          <Button
                            onClick={toggleRecording}
                            variant={isRecording ? "destructive" : "outline"}
                            size="icon"
                            className="h-[38px] w-[38px] relative overflow-hidden"
                          >
                            {isRecording && (
                              <span
                                className="absolute inset-0 rounded-md bg-primary/20 transition-transform origin-bottom"
                                style={{ transform: `scaleY(${audioLevel})` }}
                              />
                            )}
                            <span className="relative z-10">
                              {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                            </span>
                          </Button>
                          {isRecording && (
                            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-destructive animate-pulse" />
                          )}
                        </div>
                        <Textarea
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              setSelectedModelId(model.id);
                              loadModel();
                            }
                          }}
                          placeholder="Scrivi e premi Invio per avviare..."
                          className="min-h-[38px] max-h-[80px] resize-none text-sm"
                        />
                        <Button
                          onClick={() => {
                            setSelectedModelId(model.id);
                            loadModel();
                          }}
                          size="icon"
                          className="shrink-0 h-[38px] w-[38px]"
                          disabled={!inputText.trim()}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-xs text-destructive">{errorMsg}</p>
            </div>
          )}

          <Button onClick={loadModel} className="w-full" size="lg">
            <Download className="h-4 w-4 mr-2" />
            Scarica e Avvia {selectedModel.name}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            Il modello viene scaricato nella cache del browser. Non occupa spazio di archiviazione del tuo account.
          </p>
        </div>
      )}

      {/* Loading */}
      {status === "loading" && (
        <div className="p-6 border border-border rounded-xl bg-secondary/20 space-y-4">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
            <h4 className="font-medium text-sm">Download {selectedModel.name}</h4>
            <p className="text-xs text-muted-foreground mt-1">{loadMessage}</p>
          </div>
          <Progress value={loadProgress} className="h-2" />
          <p className="text-xs text-muted-foreground text-center">
            {loadProgress}% • Il download sarà memorizzato nella cache per i prossimi utilizzi
          </p>
        </div>
      )}

      {/* Ready - Chat Interface (Local or Z.AI) */}
      {(status === "ready" || status === "zai-ready") && (
        <div className="space-y-3">
          {/* Model info bar */}
          <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center gap-2">
              {status === "zai-ready" ? <Cloud className="h-4 w-4 text-primary" /> : <CheckCircle className="h-4 w-4 text-primary" />}
              <div>
                <p className="text-sm font-medium">{status === "zai-ready" ? "Z.AI GLM-4 Flash" : selectedModel.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {status === "zai-ready" ? (
                    <><Cloud className="h-3 w-3" /> Cloud • Pronto</>
                  ) : (
                    <><WifiOff className="h-3 w-3" /> Offline • Pronto</>
                  )}
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => { setMessages([]); }} title="Nuova chat">
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { if (status === "zai-ready") { setStatus("idle"); setMessages([]); } else { unloadModel(); } }} title={status === "zai-ready" ? "Chiudi Z.AI" : "Scarica modello"}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>

          {/* Chat messages */}
          <div 
            ref={chatContainerRef}
            className="space-y-3 max-h-[400px] overflow-y-auto p-3 border border-border rounded-xl bg-card"
          >
            {messages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {status === "zai-ready" ? <Cloud className="h-10 w-10 mx-auto mb-3 opacity-50" /> : <Bot className="h-10 w-10 mx-auto mb-3 opacity-50" />}
                <p className="text-sm">Scrivi un messaggio per iniziare!</p>
                <p className="text-xs mt-1">{status === "zai-ready" ? "Chat con Z.AI GLM-4 Flash via cloud" : "L'A.I. risponde interamente sul tuo dispositivo"}</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm ${
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-secondary text-secondary-foreground"
                  }`}>
                    {msg.content || (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Loader2 className="h-3 w-3 animate-spin" /> Penso...
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <div className="relative shrink-0">
              <Button
                onClick={toggleRecording}
                variant={isRecording ? "destructive" : "outline"}
                size="icon"
                className="h-[44px] w-[44px] relative overflow-hidden"
                disabled={isGenerating}
              >
                {isRecording && (
                  <span
                    className="absolute inset-0 rounded-md bg-primary/20 transition-transform origin-bottom"
                    style={{ transform: `scaleY(${audioLevel})` }}
                  />
                )}
                <span className="relative z-10">
                  {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </span>
              </Button>
              {isRecording && (
                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-destructive animate-pulse" />
              )}
            </div>
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Scrivi o parla..."
              className="min-h-[44px] max-h-[120px] resize-none"
              disabled={isGenerating}
            />
            <Button 
              onClick={status === "zai-ready" ? sendZaiMessage : sendMessage} 
              disabled={!inputText.trim() || isGenerating}
              size="icon"
              className="shrink-0 h-[44px] w-[44px]"
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Other available models */}
          {AVAILABLE_MODELS.filter(m => m.id !== selectedModelId).length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground font-medium">Cambia modello A.I.</p>
              <div className="grid gap-1.5">
                {AVAILABLE_MODELS.filter(m => m.id !== selectedModelId).map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      unloadModel();
                      setTimeout(() => {
                        setSelectedModelId(model.id);
                      }, 100);
                    }}
                    disabled={isGenerating}
                    className="p-2.5 rounded-lg border border-border hover:border-primary/50 bg-secondary/20 text-left transition-all disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-xs">{model.name}</span>
                        {cachedModels.has(model.id) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold">
                            <CheckCircle className="h-2.5 w-2.5" />
                            Scaricato
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground">{model.size}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{model.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LocalAIManager;
