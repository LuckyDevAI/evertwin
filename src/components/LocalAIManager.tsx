import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Cpu, Download, Trash2, MessageSquare, Send, Loader2,
  WifiOff, CheckCircle, AlertCircle, RefreshCw, Bot, Mic, MicOff, Satellite, ShieldCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { hasLocalAIConsent, setLocalAIConsent } from "@/lib/localAIConsent";
import { AVAILABLE_MODELS, DEFAULT_LOCAL_MODEL, modelAppConfig, modelSize } from "@/lib/localAIModels";
import { findDownloadedModels, requestLocalAIPersistence } from "@/lib/localAIStorage";
import { useLocalAIAccount } from "@/hooks/useLocalAIAccount";
import { supabase } from "@/integrations/supabase/client";



interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  thinking?: string;
}

type EngineStatus = "idle" | "loading" | "ready" | "error" | "chatting";

const LocalAIManager = () => {
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [selectedModelId, setSelectedModelId] = useState(DEFAULT_LOCAL_MODEL);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMessage, setLoadMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cachedModels, setCachedModels] = useState<Set<string>>(new Set());
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [consentOpen, setConsentOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const account = useLocalAIAccount(userId);
  const accountRef = useRef(account);
  accountRef.current = account;
  const userRef = useRef(userId);
  userRef.current = userId;
  const selectionTouched = useRef(false);
  const cacheChecked = useRef(false);
  const loadToken = useRef(0);
  const pendingLoadRef = useRef(false);
  const engineRef = useRef<any>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();

  // Detect iOS/iPadOS devices upfront
  const isIOS = useCallback(() => {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }, []);

  useEffect(() => {
    let active = true;
    let authEventSeen = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventSeen = true;
      if (active) setUserId(session?.user.id ?? null);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (active && !authEventSeen) setUserId(data.session?.user.id ?? null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    selectionTouched.current = false;
    setSelectedModelId(DEFAULT_LOCAL_MODEL);
    setMessages([]); setStatus("idle"); setIsGenerating(false);
    loadToken.current += 1;
    const oldEngine = engineRef.current;
    engineRef.current = null;
    void oldEngine?.unload().catch(() => {});
  }, [userId]);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const found = await findDownloadedModels();
        if (active) { cacheChecked.current = true; setCachedModels(found); }
      } catch { /* Storage unavailable: no false downloaded badges. */ }
    };
    void check();
    window.addEventListener("focus", check);
    return () => { active = false; window.removeEventListener("focus", check); };
  }, [status]);

  useEffect(() => {
    if (!account.ready || !cacheChecked.current || selectionTouched.current) return;
    const preferred = account.selected;
    const local = AVAILABLE_MODELS.find(model => cachedModels.has(model.id));
    setSelectedModelId(preferred ?? local?.id ?? DEFAULT_LOCAL_MODEL);
  }, [account.ready, account.selected, cachedModels]);

  useEffect(() => {
    if (!userId || !account.ready) return;
    for (const id of cachedModels) {
      if (!account.downloads.some(download => download.id === id)) account.recordDownload(id);
    }
  }, [userId, account.ready, account.downloads, account.recordDownload, cachedModels]);

  const selectModel = useCallback((id: string) => {
    selectionTouched.current = true;
    setSelectedModelId(id);
    accountRef.current.select(id);
  }, []);

  useEffect(() => () => {
    loadToken.current += 1;
    void engineRef.current?.unload().catch(() => {});
    recognitionRef.current?.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    void audioContextRef.current?.close().catch(() => {});
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const isIOSDevice = isIOS;

  const checkWebGPU = useCallback(async (): Promise<boolean> => {
    if (!navigator.gpu) {
      if (isIOSDevice()) {
        setErrorMsg("I modelli AI locali non sono ancora supportati su iPad/iPhone. Usa la sezione 'Parlo con me stesso AI' per chattare con il tuo gemello digitale tramite cloud.");
      } else {
        setErrorMsg("Il tuo browser non supporta WebGPU. Usa Chrome 113+ o Edge 113+.");
      }
      return false;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        if (isIOSDevice()) {
          setErrorMsg("I modelli AI locali non sono disponibili su questo dispositivo. Usa la sezione 'Parlo con me stesso AI' per il gemello digitale.");
        } else {
          setErrorMsg("Nessun adattatore GPU trovato. Assicurati che la GPU sia abilitata.");
        }
        return false;
      }
      return true;
    } catch {
      setErrorMsg("Errore nell'accesso alla GPU. Prova a usare il gemello digitale cloud nella sezione 'Parlo con me stesso AI'.");
      return false;
    }
  }, [isIOSDevice]);

  const loadModel = useCallback(async () => {
    if (!hasLocalAIConsent()) {
      pendingLoadRef.current = true;
      setConsentOpen(true);
      return;
    }
    if (status === "loading") return;
    const owner = userRef.current;
    const token = ++loadToken.current;
    setErrorMsg(null);
    const gpuReady = await checkWebGPU();
    if (token !== loadToken.current || owner !== userRef.current) return;
    if (!gpuReady) {
      setStatus("error");
      return;
    }

    setStatus("loading");
    setLoadProgress(0);
    setLoadMessage("Inizializzazione...");

    try {
      const webllm = await import("@mlc-ai/web-llm");
      
      const protectedStorage = await requestLocalAIPersistence();
      if (!protectedStorage) toast({ title: "Spazio non protetto", description: "Il modello resta sul dispositivo, ma il sistema può eliminarlo se manca spazio." });
      if (token !== loadToken.current || owner !== userRef.current) return;
      const engineOptions = {
        initProgressCallback: (report: { progress: number; text: string }) => {
          if (token !== loadToken.current) return;
          setLoadProgress(Math.round(report.progress * 100));
          setLoadMessage(report.text || "Download in corso...");
        },
        appConfig: modelAppConfig(selectedModelId, webllm.modelLibURLPrefix, webllm.modelVersion),
      };

      const engine = await webllm.CreateMLCEngine(selectedModelId, engineOptions);

      if (token !== loadToken.current || owner !== userRef.current) {
        await engine.unload(); return;
      }
      engineRef.current = engine;
      const downloaded = await findDownloadedModels();
      if (token !== loadToken.current || owner !== userRef.current) return;
      setCachedModels(downloaded);
      if (downloaded.has(selectedModelId)) accountRef.current.recordDownload(selectedModelId);
      accountRef.current.select(selectedModelId);
      setStatus("ready");
      setMessages([]);
      toast({ title: "Gemello AGI pronto! 🤖", description: "100% locale — funziona anche offline" });
    } catch (err: any) {
      if (token !== loadToken.current || owner !== userRef.current) return;
      console.error("Error loading model:", err);
      const msg = err.message || "Errore nel caricamento del modello";
      if (isIOSDevice()) {
        setErrorMsg("Download del modello non riuscito su questo dispositivo. I modelli AI locali richiedono WebGPU, non ancora disponibile su iPad/iPhone. Usa 'Parlo con me stesso AI' per l'gemello digitale cloud.");
      } else if (msg.includes("TVMWasmPackedCFunc") || msg.includes("function import requires a callable")) {
        setErrorMsg("Il tuo browser non supporta completamente WebGPU/WebAssembly per questo modello. Prova con un browser aggiornato (Chrome 120+) oppure usa 'Parlo con me stesso AI' per l'gemello digitale cloud.");
      } else {
        setErrorMsg(msg);
      }
      setStatus("error");
    }
  }, [selectedModelId, checkWebGPU, toast, status]);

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
    toast({ title: "Modello chiuso", description: "Il download rimane salvato sul dispositivo." });
  }, [toast]);

  const sendMessage = useCallback(async () => {
    if (!inputText.trim() || !engineRef.current || isGenerating) return;
    const token = loadToken.current;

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
            content: "Sei Gemello AGI v10.10.10, un gemello digitale personale in italiano. Rispondi in modo utile, conciso e naturale. Sei un gemello digitale che aiuta l'utente nella vita quotidiana. Funzioni interamente sul dispositivo dell'utente, senza cloud." 
          },
          ...newMessages,
        ],
        stream: true,
      });

      let fullContent = "";
      setMessages(prev => [...prev, { role: "assistant", content: "", thinking: "" }]);

      for await (const chunk of response) {
        if (token !== loadToken.current) return;
        const delta = chunk.choices[0]?.delta?.content || "";
        fullContent += delta;

        // Parse <think> tags for chain-of-thought
        const thinkMatch = fullContent.match(/^<think>([\s\S]*?)(<\/think>)?([\s\S]*)$/);
        if (thinkMatch) {
          const thinkContent = thinkMatch[1] || "";
          const thinkClosed = !!thinkMatch[2];
          const afterThink = thinkClosed ? (thinkMatch[3] || "").trim() : "";
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "assistant", content: afterThink, thinking: thinkContent.trim() };
            return updated;
          });
        } else {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "assistant", content: fullContent };
            return updated;
          });
        }
      }
    } catch (err: any) {
      if (token !== loadToken.current) return;
      console.error("Generation error:", err);
      toast({ title: "Errore", description: "Errore nella generazione della risposta", variant: "destructive" });
    } finally {
      if (token === loadToken.current) setIsGenerating(false);
    }
  }, [inputText, messages, isGenerating, toast]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };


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
    <div className="space-y-3 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
      {/* Header */}
      <div className="flex items-center justify-center gap-2">
        <div className="inline-flex shrink-0 items-center justify-center w-8 h-8 rounded-lg bg-gradient-primary">
          <Cpu className="h-4 w-4 text-primary-foreground" />
        </div>
        <h3 className="font-display text-base font-semibold">AI in locale su tuo SmartPhone <WifiOff className="inline-block w-4 h-4 ml-1" /></h3>
        
      </div>


      {/* iOS/iPadOS incompatibility notice */}
      {isIOS() ? (
        <div className="p-4 rounded-lg bg-accent/50 border border-accent space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Non disponibile su questo dispositivo</p>
              <p className="text-xs text-muted-foreground mt-1">
                I modelli AI locali richiedono WebGPU, una tecnologia non ancora supportata su iPad e iPhone.
                Usa la sezione <strong>"Parlo con me stesso AI"</strong> per chattare con il tuo gemello digitale tramite cloud.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Puoi continuare a usare tutte le altre funzionalità dell'app normalmente.
              </p>
            </div>
          </div>
        </div>
      ) : (<>



      {/* Status + Model Select (when idle or error) */}
      {(status === "idle" || status === "error") && (
        <div className="space-y-3">
          {/* Model selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">🧠 Scegli il tuo Modello AI da scaricare. <Satellite className="inline-block w-4 h-4" /> Nessun dato inviato ai cloud. Privacy totale.</label>
            <div className="flex items-start gap-2 p-2 rounded-lg bg-accent/50 border border-accent">
              <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                <strong>Attenzione:</strong> I modelli AI occupano da {modelSize(AVAILABLE_MODELS[0])} a {modelSize(AVAILABLE_MODELS[AVAILABLE_MODELS.length - 1])} di spazio. 
                Assicurati di avere una connessione Wi-Fi stabile e sufficiente memoria disponibile sul dispositivo. 
                Una volta scaricato, il modello resta sul dispositivo e funziona offline.
              </p>
            </div>
            <div className="grid gap-2">
              {AVAILABLE_MODELS.map((model) => (
                <div key={model.id} className="space-y-2">
                  <Button
                    variant="ghost"
                    onClick={() => selectModel(model.id)}
                    className={`block h-auto whitespace-normal w-full p-2.5 rounded-lg border text-left transition-all ${
                      selectedModelId === model.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50 bg-secondary/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-medium text-sm">{model.name}</span>
                        {cachedModels.has(model.id) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold">
                            <CheckCircle className="h-2.5 w-2.5" />
                            Scaricato
                          </span>
                        )}
                        {!cachedModels.has(model.id) && account.downloads.some(d => d.id === model.id) && (
                          <span className="text-[10px] text-muted-foreground">Nell’account · da scaricare qui</span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">{modelSize(model)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{model.description}</p>
                  </Button>

                  {/* Show chat + mic for cached & selected model */}
                  {cachedModels.has(model.id) && selectedModelId === model.id && (
                    <div className="space-y-2 pl-2 pr-2">
                      <Button
                        onClick={() => {
                          selectModel(model.id);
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
                              selectModel(model.id);
                              loadModel();
                            }
                          }}
                          placeholder="Scrivi e premi Invio per avviare..."
                          className="min-h-[38px] max-h-[80px] resize-none text-sm"
                        />
                        <Button
                          onClick={() => {
                            selectModel(model.id);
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
            <div className="p-3 rounded-lg bg-accent/50 border border-accent flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs text-foreground">{errorMsg}</p>
                <p className="text-xs text-muted-foreground">Puoi continuare a usare tutte le altre funzionalità dell'app normalmente.</p>
              </div>
            </div>
          )}

          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-20 bg-background py-2">
          <Button onClick={loadModel} className="w-full whitespace-normal h-auto min-h-11 py-2" size="lg">
            <Download className="h-4 w-4 mr-2" />
            {cachedModels.has(selectedModelId) ? "Avvia Chat con" : "Scarica e Avvia"} {selectedModel.name}
          </Button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Il modello resta su questo dispositivo. Nell’account vengono salvati solo il nome e la data del download, non le conversazioni.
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

      {/* Ready - Chat Interface */}
      {status === "ready" && (
        <div className="space-y-3">
          {/* Model info bar */}
          <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-medium">{selectedModel.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <WifiOff className="h-3 w-3" /> Offline • Pronto
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => { setMessages([]); }} title="Nuova chat">
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={unloadModel} title="Chiudi modello (conserva il download)">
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
                <Bot className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">Scrivi un messaggio per iniziare!</p>
                <p className="text-xs mt-1">Gemello AGI risponde interamente sul tuo dispositivo</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] space-y-1.5`}>
                    {/* Thinking block (chain-of-thought) */}
                    {msg.thinking && (
                      <details className="group" open={!msg.content && isGenerating}>
                        <summary className="cursor-pointer flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                          <span className="text-amber-500">💭</span>
                          <span>Ragionamento</span>
                          {!msg.content && isGenerating && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                        </summary>
                        <div className="mt-1 px-3 py-2 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                          {msg.thinking}
                        </div>
                      </details>
                    )}
                    {/* Message content */}
                    <div className={`px-3 py-2 rounded-xl text-sm ${
                      msg.role === "user" 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-secondary-foreground"
                    }`}>
                      {msg.content || (
                        msg.thinking ? (
                          <span className="inline-flex items-center gap-1 text-muted-foreground text-xs">
                            <Loader2 className="h-3 w-3 animate-spin" /> Sto ragionando...
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" /> Penso...
                          </span>
                        )
                      )}
                    </div>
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
              onClick={sendMessage} 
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
              <p className="text-xs text-muted-foreground font-medium">Cambia modello Gemello AGI</p>
              <div className="grid gap-1.5">
                {AVAILABLE_MODELS.filter(m => m.id !== selectedModelId).map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      unloadModel();
                      setTimeout(() => {
                        selectModel(model.id);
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
                      <span className="text-[10px] text-muted-foreground">{modelSize(model)}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{model.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      </>)}

      {/* Disclaimer obbligatorio prima del download del modello AI locale */}
      <AlertDialog open={consentOpen} onOpenChange={(o) => {
        if (!o) { pendingLoadRef.current = false; setConsentOpen(false); }
      }}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Disclaimer modello AI scaricabile
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-foreground leading-relaxed">
                <p>
                  Stai per scaricare un modello di intelligenza artificiale
                  che verrà eseguito <strong>interamente sul tuo dispositivo</strong>.
                  Prima di procedere leggi e accetta quanto segue.
                </p>

                <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
                  <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Cosa viene scaricato
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    <li>Pesi del modello ({modelSize(AVAILABLE_MODELS[0])} – {modelSize(AVAILABLE_MODELS[AVAILABLE_MODELS.length - 1])}) e libreria WebGPU.</li>
                    <li>File salvati nella cache del browser, non sui server di Gemello AGI.</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
                  <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Da dove
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    <li><strong>Hugging Face</strong> e repository <strong>MLC-AI</strong> (pesi quantizzati).</li>
                    <li>Librerie WebGPU pubbliche (GitHub).</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
                  <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                    Cosa NON viene inviato
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    <li>Le tue conversazioni: restano sul dispositivo, mai inviate al cloud.</li>
                    <li>Nessun dato sanitario o biometrico. Nell’account registriamo solo nome e data dei modelli scaricati e il modello scelto.</li>
                  </ul>
                </div>

                <p className="text-xs text-muted-foreground">
                  Il download usa la tua connessione e occupa spazio in cache.
                  L'esecuzione richiede WebGPU e può consumare RAM, GPU e batteria
                  in modo significativo. I modelli sono forniti "as is" dai rispettivi
                  autori (Meta, Microsoft, Google, HuggingFace, DeepSeek, MLC-AI), senza alcuna garanzia
                  da parte di Gemello AGI. Puoi rimuovere il modello in qualsiasi
                  momento svuotando la cache del browser.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { pendingLoadRef.current = false; }}>
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setLocalAIConsent(true);
                setConsentOpen(false);
                if (pendingLoadRef.current) {
                  pendingLoadRef.current = false;
                  // Retry the download with consent now granted
                  setTimeout(() => loadModel(), 0);
                }
              }}
            >
              Accetto e scarica
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LocalAIManager;
