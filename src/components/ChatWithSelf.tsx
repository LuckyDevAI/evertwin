import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Bot, Sparkles, Mic, MicOff, PhoneOff, Volume2, VolumeX, Smile, Briefcase, Flame, GraduationCap, Pause, Square, Loader2, Download } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";
import { useQueryClient } from "@tanstack/react-query";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import ChatMessages from "@/components/chat/ChatMessages";
import SavedChatsRegistry from "@/components/SavedChatsRegistry";
import { useTTS } from "@/hooks/useTTS";

interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

const CLOSE_PHRASES = [
  "chiudi chat", "chiudi la chat", "termina chat", "termina la chat",
  "riattacco", "riattacca", "ti richiamo dopo",
];

const PERSONALITIES = [
  { key: "my_personality", label: "🪞 Mia Personalità", icon: Smile },
  { key: "friendly", label: "😊 Amichevole", icon: Smile },
  { key: "formal", label: "👔 Formale", icon: Briefcase },
  { key: "ironic", label: "😏 Ironico", icon: Flame },
  { key: "motivational", label: "💪 Motivazionale", icon: GraduationCap },
  { key: "poetic_philosophical", label: "🎶🧠 Poetico-Filosofico", icon: GraduationCap },
] as const;

const QUICK_SUGGESTIONS = [
  "Come stai oggi?",
  "Raccontami un ricordo bello",
  "Cosa pensi del futuro?",
  "Dammi un consiglio",
  "Cosa ti rende felice?",
  "Genera un'immagine di un tramonto",
];

interface ChatWithSelfProps {
  autoStartVoice?: boolean;
  onVoiceStarted?: () => void;
}

const ChatWithSelf = ({ autoStartVoice, onVoiceStarted }: ChatWithSelfProps = {}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatActive, setChatActive] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [useClonedVoice, setUseClonedVoice] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [personality, setPersonality] = useState("my_personality");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const pendingMessagesRef = useRef<Message[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const kokoroTTS = useTTS();

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      kokoroTTS.stop();
    };
  }, []);

  const speakText = useCallback(async (text: string) => {
    if (!ttsEnabled) return;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    if (window.speechSynthesis?.speaking) { window.speechSynthesis.cancel(); }
    kokoroTTS.stop();
    if (recognitionRef.current && isVoiceActive) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setIsSpeaking(true);

    // If NOT using cloned voice, use free browser speechSynthesis (no API cost)
    if (!useClonedVoice) {
      // Use Kokoro local TTS (free, private, no API cost)
      try {
        kokoroTTS.speak(text.substring(0, 500)).then(() => {
          setIsSpeaking(false);
          if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
        }).catch(() => {
          setIsSpeaking(false);
          if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
        });
      } catch (error) {
        console.error("Kokoro TTS error:", error);
        setIsSpeaking(false);
        if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
      }
      return;
    }

    // Cloned voice: use ElevenLabs via edge function
    // Pre-create and unlock Audio element within user gesture context
    const audio = new Audio();
    audio.preload = "auto";
    audio.play().catch(() => {}); // unlock for autoplay policy
    audioRef.current = audio;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setIsSpeaking(false); return; }
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak-reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ text: text.substring(0, 1000), useClonedVoice: true }),
        }
      );
      if (!response.ok) throw new Error("TTS failed");
      const data = await response.json();
      if (data.audioContent) {
        audio.src = `data:audio/mpeg;base64,${data.audioContent}`;
        audio.onended = () => {
          setIsSpeaking(false); audioRef.current = null;
          if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
        };
        audio.onerror = () => {
          setIsSpeaking(false); audioRef.current = null;
          if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
        };
        await audio.play();
      } else {
        setIsSpeaking(false); audioRef.current = null;
      }
    } catch (error) {
      console.error("ElevenLabs TTS error:", error);
      // Fallback to browser TTS if ElevenLabs fails
      try {
        const utterance = new SpeechSynthesisUtterance(text.substring(0, 500));
        utterance.lang = "it-IT";
        utterance.onend = () => { setIsSpeaking(false); if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} } };
        utterance.onerror = () => { setIsSpeaking(false); };
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
      audioRef.current = null;
      if (recognitionRef.current && isVoiceActive) { try { recognitionRef.current.start(); } catch {} }
    }
  }, [ttsEnabled, useClonedVoice, isVoiceActive]);

  const generateImage = useCallback(async (prompt: string) => {
    setIsGeneratingImage(true);
    const userMessage: Message = { role: "user", content: `🎨 ${prompt}` };
    setMessages(prev => [...prev, userMessage]);

    try {
      const response = await supabase.functions.invoke("chat-with-self", {
        body: { messages: [...messages, userMessage], generateImage: true, personality },
      });
      if (response.error) throw new Error(response.error.message);
      const assistantMessage: Message = {
        role: "assistant",
        content: response.data.content,
        images: response.data.images || [],
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Image gen error:", error);
      toast({ title: "Errore", description: "Impossibile generare l'immagine.", variant: "destructive" });
    } finally {
      setIsGeneratingImage(false);
    }
  }, [messages, personality, toast]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    // Check if the user wants to generate an image
    const lowerText = text.trim().toLowerCase();
    if (lowerText.startsWith("genera un'immagine") || lowerText.startsWith("genera immagine") || lowerText.startsWith("crea un'immagine") || lowerText.startsWith("disegna")) {
      generateImage(text.trim());
      setInput("");
      return;
    }

    const userMessage: Message = { role: "user", content: text.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await supabase.functions.invoke("chat-with-self", {
        body: { messages: [...messages, userMessage], personality },
      });
      if (response.error) throw new Error(response.error.message);
      const assistantMessage: Message = { role: "assistant", content: response.data.content };
      setMessages(prev => [...prev, assistantMessage]);
      // Auto-read: speak automatically after receiving response
      if (ttsEnabled) {
        speakText(response.data.content);
      }
    } catch (error) {
      console.error("Chat error:", error);
      toast({ title: t('common.error'), description: t('chat.error'), variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, toast, t, speakText, personality, generateImage, ttsEnabled]);

  const requestCloseChat = useCallback(() => {
    recognitionRef.current?.abort();
    setIsVoiceActive(false);
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    kokoroTTS.stop();
    setIsSpeaking(false);
    if (messages.length > 0) {
      pendingMessagesRef.current = [...messages];
      setShowSavePrompt(true);
      setChatActive(false);
    } else {
      setChatActive(false);
      toast({ title: "Chat terminata", description: "A dopo! 👋" });
    }
  }, [messages, toast]);

  const saveConversation = useCallback(async () => {
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");
      const msgs = pendingMessagesRef.current;
      const firstUserMsg = msgs.find(m => m.role === "user");
      const title = firstUserMsg
        ? firstUserMsg.content.slice(0, 80) + (firstUserMsg.content.length > 80 ? "..." : "")
        : `Chiacchierata del ${new Date().toLocaleDateString("it-IT")}`;
      const { error } = await supabase.from("saved_chats").insert({
        user_id: user.id, title,
        messages: msgs as unknown as import('@/integrations/supabase/types').Json,
        message_count: msgs.length,
      });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["saved-chats"] });
      toast({ title: "Salvata! ✨", description: "La chiacchierata è stata salvata per istruire il tuo gemello digitale." });
    } catch (error) {
      console.error("Error saving chat:", error);
      toast({ title: "Errore", description: "Impossibile salvare la chiacchierata.", variant: "destructive" });
    } finally {
      setIsSaving(false); setShowSavePrompt(false); setMessages([]); pendingMessagesRef.current = [];
    }
  }, [toast, queryClient]);

  const discardConversation = useCallback(() => {
    setShowSavePrompt(false); setMessages([]); pendingMessagesRef.current = [];
    toast({ title: "Chat terminata", description: "A dopo! 👋" });
  }, [toast]);

  useEffect(() => {
    if (autoStartVoice) { startVoiceSession(); onVoiceStarted?.(); }
  }, [autoStartVoice]);

  const startVoiceSession = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Non supportato", description: "Il tuo browser non supporta il riconoscimento vocale.", variant: "destructive" });
      return;
    }
    setChatActive(true); setIsVoiceActive(true);
    const recognition = new SpeechRecognition();
    recognition.lang = "it-IT"; recognition.continuous = true; recognition.interimResults = false;
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (!event.results[i].isFinal) continue;
        const transcript = event.results[i][0].transcript.trim();
        if (CLOSE_PHRASES.some(p => transcript.toLowerCase().includes(p))) { requestCloseChat(); return; }
        if (transcript) sendMessage(transcript);
      }
    };
    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setIsVoiceActive(false);
        toast({ title: "Permesso negato", description: "Abilita il microfono.", variant: "destructive" });
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setTimeout(() => { if (recognitionRef.current && isVoiceActive) try { recognitionRef.current.start(); } catch {} }, 500);
      }
    };
    recognition.onend = () => {
      setTimeout(() => { if (recognitionRef.current && isVoiceActive) try { recognitionRef.current.start(); } catch {} }, 100);
    };
    recognitionRef.current = recognition; recognition.start();
  }, [toast, requestCloseChat, sendMessage, isVoiceActive]);

  const stopVoice = useCallback(() => { recognitionRef.current?.abort(); setIsVoiceActive(false); }, []);
  const toggleVoice = useCallback(() => { isVoiceActive ? stopVoice() : startVoiceSession(); }, [isVoiceActive, stopVoice, startVoiceSession]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  // Helper: read last assistant message aloud
  const readLastResponse = useCallback(() => {
    const lastAssistant = [...messages].reverse().find(m => m.role === "assistant");
    if (lastAssistant) {
      speakText(lastAssistant.content);
    } else {
      toast({ title: "Nessuna risposta", description: "Non c'è ancora una risposta da leggere." });
    }
  }, [messages, speakText, toast]);

  // Save prompt
  if (showSavePrompt) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-2">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-primary mb-1.5">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <h3 className="font-display text-lg font-semibold">Chiacchierata terminata</h3>
          <p className="text-sm text-muted-foreground">
            Vuoi salvare questa conversazione?<br />
            Aiuterà a istruire meglio il tuo gemello digitale.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm">
              <span className="font-medium">{pendingMessagesRef.current.length} messaggi</span>
              <span className="text-muted-foreground ml-2">in questa sessione</span>
            </div>
            <ContentPrivacyMenu contentId={`chat-save-${Date.now()}`} onEdit={() => {}} onAdd={saveConversation} onDelete={discardConversation} />
          </div>
          <div className="max-h-[150px] overflow-y-auto space-y-1.5 border-t border-border pt-2">
            {pendingMessagesRef.current.slice(-4).map((msg, i) => (
              <div key={i} className={`text-xs p-1.5 rounded ${msg.role === "user" ? "bg-primary/10 ml-4" : "bg-secondary mr-4"}`}>
                <span className="font-medium text-[10px] uppercase text-muted-foreground">{msg.role === "user" ? "Tu" : "Gemello"}</span>
                <p className="truncate">{msg.content}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={saveConversation} disabled={isSaving} className="flex-1" size="sm">
              {isSaving ? "Salvataggio..." : "💾 Salva chiacchierata"}
            </Button>
            <Button onClick={discardConversation} variant="ghost" size="sm">No, scarta</Button>
          </div>
        </div>
        <SavedChatsRegistry />
      </div>
    );
  }

  // Inactive state
  if (!chatActive) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-2">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-primary mb-1.5">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <h3 className="font-display text-lg font-semibold">{t('chat.title')}</h3>
          <p className="text-sm text-muted-foreground">{t('chat.description')}</p>
        </div>

        {/* Personality selector */}
        <div className="p-3 rounded-lg border border-border bg-card space-y-2">
          <span className="text-sm font-medium">🎭 Personalità del gemello</span>
          <div className="grid grid-cols-2 gap-2">
            {PERSONALITIES.map(p => (
              <Button
                key={p.key}
                variant={personality === p.key ? "default" : "outline"}
                size="sm"
                onClick={() => setPersonality(p.key)}
                className="text-xs justify-start"
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="h-[300px] border border-border rounded-xl p-4 bg-secondary/20 flex flex-col items-center justify-center gap-6">
          <Bot className="h-12 w-12 text-muted-foreground opacity-50" />
          <p className="text-sm text-muted-foreground text-center">
            {t('chat.empty')}<br />{t('chat.empty.hint')}
          </p>
          <div className="flex flex-col items-center gap-3">
            <Button onClick={startVoiceSession} size="lg" className="gap-2 rounded-full px-6">
              <Mic className="h-5 w-5" />
              Inizia Chat con microfono
            </Button>
            <Button onClick={() => setChatActive(true)} variant="ghost" size="sm" className="text-muted-foreground">
              oppure scrivi un messaggio
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Di' <code className="bg-secondary px-1.5 py-0.5 rounded text-xs">"Apri chat"</code>, <code className="bg-secondary px-1.5 py-0.5 rounded text-xs">"Chat"</code> o <code className="bg-secondary px-1.5 py-0.5 rounded text-xs">"Parliamo"</code> per attivare
          </p>
        </div>

        {/* Voice preference */}
        <div className="p-3 rounded-lg border border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-primary" />
              Voce del gemello
            </span>
            <Button variant={ttsEnabled ? "default" : "outline"} size="sm" onClick={() => setTtsEnabled(!ttsEnabled)} className="gap-1.5">
              {ttsEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              {ttsEnabled ? "Attiva" : "Disattiva"}
            </Button>
          </div>
          {ttsEnabled && (
            <div className="flex gap-2">
              <Button variant={useClonedVoice ? "default" : "outline"} size="sm" onClick={() => setUseClonedVoice(true)} className="flex-1 text-xs">🎙️ La mia voce</Button>
              <Button variant={!useClonedVoice ? "default" : "outline"} size="sm" onClick={() => setUseClonedVoice(false)} className="flex-1 text-xs">🗣️ Altra voce</Button>
            </div>
          )}
        </div>

        <SavedChatsRegistry />
      </div>
    );
  }




  // Active chat
  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-primary">
          <Sparkles className="h-4 w-4 text-primary-foreground" />
        </div>
        <h3 className="font-display text-base font-semibold">{t('chat.title')}</h3>
        {isSpeaking && (
          <div className="flex items-center gap-1 text-xs text-primary ml-auto">
            <Volume2 className="h-3 w-3 animate-pulse" /> Legge...
          </div>
        )}
      </div>

      {/* Personality quick selector */}
      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-secondary/50 text-xs overflow-x-auto">
        <span className="text-muted-foreground shrink-0">🎭</span>
        {PERSONALITIES.map(p => (
          <button key={p.key} onClick={() => setPersonality(p.key)} className={`px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap transition-colors ${personality === p.key ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-secondary/80'}`}>
            {p.label.split(' ')[0]} {p.label.split(' ').slice(1).join(' ')}
          </button>
        ))}
      </div>

      {isVoiceActive && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Microfono attivo — parla liberamente
        </div>
      )}

      {/* Kokoro TTS model loading indicator */}
      {kokoroTTS.state === "loading" && !useClonedVoice && (
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-accent/50 border border-accent text-xs text-accent-foreground animate-in fade-in slide-in-from-top-1">
          <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
          <div className="flex-1 space-y-1">
            <span className="font-medium">Caricamento modello vocale Kokoro…</span>
            <Progress value={undefined} className="h-1.5" />
          </div>
        </div>
      )}

      {/* Messages area */}
      <ChatMessages messages={messages} isLoading={isLoading || isGeneratingImage} />

      {/* Quick suggestions */}
      {messages.length < 3 && !isLoading && !isGeneratingImage && (
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SUGGESTIONS.map((suggestion, i) => (
            <button
              key={i}
              onClick={() => sendMessage(suggestion)}
              className="text-xs px-3 py-1.5 rounded-full border border-border bg-card hover:bg-secondary transition-colors text-foreground"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Text input */}
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('chat.placeholder')}
        className="min-h-[50px] resize-none"
        disabled={isLoading || isGeneratingImage}
      />

      {/* Fixed button bar: Parla | Invia | Leggi | Fine */}
      <div className="flex gap-2 items-center">
        {/* PARLA - Microphone toggle */}
        <Button
          onClick={toggleVoice}
          variant={isVoiceActive ? "default" : "outline"}
          size="sm"
          className={`flex-1 gap-1.5 rounded-full ${isVoiceActive ? 'animate-pulse' : ''}`}
        >
          {isVoiceActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          {isVoiceActive ? "Ascolta..." : "Parla"}
        </Button>

        {/* INVIA - Send message */}
        <Button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isLoading || isGeneratingImage}
          size="sm"
          className="flex-1 gap-1.5 rounded-full"
        >
          <Send className="h-4 w-4" />
          Invia
        </Button>

        {/* LEGGI - Read last response aloud / Pause / Stop */}
        {(kokoroTTS.state === "speaking" || kokoroTTS.state === "paused") && !useClonedVoice ? (
          <>
            {kokoroTTS.state === "speaking" ? (
              <Button onClick={() => kokoroTTS.pause()} variant="outline" size="sm" className="flex-1 gap-1.5 rounded-full">
                <Pause className="h-4 w-4" /> Pausa
              </Button>
            ) : (
              <Button onClick={() => kokoroTTS.resume()} variant="outline" size="sm" className="flex-1 gap-1.5 rounded-full">
                <Volume2 className="h-4 w-4" /> Riprendi
              </Button>
            )}
            <Button onClick={() => { kokoroTTS.stop(); setIsSpeaking(false); }} variant="destructive" size="sm" className="gap-1.5 rounded-full">
              <Square className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <Button
            onClick={readLastResponse}
            variant={isSpeaking ? "default" : "outline"}
            size="sm"
            disabled={isSpeaking || messages.filter(m => m.role === "assistant").length === 0}
            className={`flex-1 gap-1.5 rounded-full ${isSpeaking ? 'animate-pulse' : ''}`}
          >
            <Volume2 className="h-4 w-4" />
            {isSpeaking ? "Legge..." : "Leggi"}
          </Button>
        )}

        {/* FINE - Close chat */}
        <Button
          onClick={requestCloseChat}
          variant="destructive"
          size="sm"
          className="flex-1 gap-1.5 rounded-full"
        >
          <PhoneOff className="h-4 w-4" />
          Fine
        </Button>
      </div>
    </div>
  );
};

export default ChatWithSelf;
