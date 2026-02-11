import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Bot, Sparkles, Mic, MicOff, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";
import { useQueryClient } from "@tanstack/react-query";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import ChatMessages from "@/components/chat/ChatMessages";
import SavedChatsRegistry from "@/components/SavedChatsRegistry";

interface Message {
  role: "user" | "assistant";
  content: string;
}

// Close keywords — like hanging up a phone
const CLOSE_PHRASES = [
  "chiudi chat", "fine", "a dopo", "ti richiamo",
  "ciao", "riattacco", "riattacca",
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
  const [ttsEnabled, setTtsEnabled] = useState(true); // TTS on by default
  const [useClonedVoice, setUseClonedVoice] = useState(true); // Cloned voice by default
  const [isSpeaking, setIsSpeaking] = useState(false);
  const pendingMessagesRef = useRef<Message[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  // Cleanup recognition and audio on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Speak text using ElevenLabs TTS
  const speakText = useCallback(async (text: string) => {
    if (!ttsEnabled) return;

    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // Pause recognition while speaking to avoid echo
    if (recognitionRef.current && isVoiceActive) {
      try { recognitionRef.current.stop(); } catch {}
    }

    setIsSpeaking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak-reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            text: text.substring(0, 1000), // Limit to 1000 chars
            useClonedVoice,
          }),
        }
      );

      if (!response.ok) throw new Error("TTS failed");

      const data = await response.json();
      if (data.audioContent) {
        const audioUrl = `data:audio/mpeg;base64,${data.audioContent}`;
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.onended = () => {
          setIsSpeaking(false);
          audioRef.current = null;
          // Resume recognition after speaking
          if (recognitionRef.current && isVoiceActive) {
            try { recognitionRef.current.start(); } catch {}
          }
        };

        audio.onerror = () => {
          setIsSpeaking(false);
          audioRef.current = null;
          if (recognitionRef.current && isVoiceActive) {
            try { recognitionRef.current.start(); } catch {}
          }
        };

        await audio.play();
      }
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
      // Resume recognition even on error
      if (recognitionRef.current && isVoiceActive) {
        try { recognitionRef.current.start(); } catch {}
      }
    }
  }, [ttsEnabled, useClonedVoice, isVoiceActive]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: text.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await supabase.functions.invoke("chat-with-self", {
        body: { messages: [...messages, userMessage] },
      });

      if (response.error) throw new Error(response.error.message);

      const assistantMessage: Message = {
        role: "assistant",
        content: response.data.content,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      // Speak the response aloud
      speakText(response.data.content);
    } catch (error) {
      console.error("Chat error:", error);
      toast({
        title: t('common.error'),
        description: t('chat.error'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, toast, t, speakText]);

  const requestCloseChat = useCallback(() => {
    recognitionRef.current?.abort();
    setIsVoiceActive(false);

    // Stop any playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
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
      // Generate title from first user message
      const firstUserMsg = msgs.find(m => m.role === "user");
      const title = firstUserMsg
        ? firstUserMsg.content.slice(0, 80) + (firstUserMsg.content.length > 80 ? "..." : "")
        : `Chiacchierata del ${new Date().toLocaleDateString("it-IT")}`;

      const { error } = await supabase.from("saved_chats").insert({
        user_id: user.id,
        title,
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
      setIsSaving(false);
      setShowSavePrompt(false);
      setMessages([]);
      pendingMessagesRef.current = [];
    }
  }, [toast, queryClient]);

  const discardConversation = useCallback(() => {
    setShowSavePrompt(false);
    setMessages([]);
    pendingMessagesRef.current = [];
    toast({ title: "Chat terminata", description: "A dopo! 👋" });
  }, [toast]);

  // Auto-start voice from deep link
  useEffect(() => {
    if (autoStartVoice) {
      startVoiceSession();
      onVoiceStarted?.();
    }
  }, [autoStartVoice]);

  const startVoiceSession = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Non supportato", description: "Il tuo browser non supporta il riconoscimento vocale.", variant: "destructive" });
      return;
    }

    setChatActive(true);
    setIsVoiceActive(true);

    const recognition = new SpeechRecognition();
    recognition.lang = "it-IT";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (!event.results[i].isFinal) continue;
        const transcript = event.results[i][0].transcript.trim();
        const lower = transcript.toLowerCase();

        if (CLOSE_PHRASES.some(p => lower.includes(p))) {
          requestCloseChat();
          return;
        }

        if (transcript) {
          sendMessage(transcript);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setIsVoiceActive(false);
        toast({ title: "Permesso negato", description: "Abilita il microfono per usare la chat vocale.", variant: "destructive" });
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setTimeout(() => {
          if (recognitionRef.current && isVoiceActive) {
            try { recognitionRef.current.start(); } catch {}
          }
        }, 500);
      }
    };

    recognition.onend = () => {
      setTimeout(() => {
        if (recognitionRef.current && isVoiceActive) {
          try { recognitionRef.current.start(); } catch {}
        }
      }, 100);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [toast, requestCloseChat, sendMessage, isVoiceActive]);

  const stopVoice = useCallback(() => {
    recognitionRef.current?.abort();
    setIsVoiceActive(false);
  }, []);

  const toggleVoice = useCallback(() => {
    if (isVoiceActive) {
      stopVoice();
    } else {
      startVoiceSession();
    }
  }, [isVoiceActive, stopVoice, startVoiceSession]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // Save prompt state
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
            <ContentPrivacyMenu
              contentId={`chat-save-${Date.now()}`}
              onEdit={() => {}}
              onAdd={saveConversation}
              onDelete={discardConversation}
            />
          </div>

          <div className="max-h-[150px] overflow-y-auto space-y-1.5 border-t border-border pt-2">
            {pendingMessagesRef.current.slice(-4).map((msg, i) => (
              <div key={i} className={`text-xs p-1.5 rounded ${
                msg.role === "user" ? "bg-primary/10 ml-4" : "bg-secondary mr-4"
              }`}>
                <span className="font-medium text-[10px] uppercase text-muted-foreground">
                  {msg.role === "user" ? "Tu" : "Gemello"}
                </span>
                <p className="truncate">{msg.content}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Button onClick={saveConversation} disabled={isSaving} className="flex-1" size="sm">
              {isSaving ? "Salvataggio..." : "💾 Salva chiacchierata"}
            </Button>
            <Button onClick={discardConversation} variant="ghost" size="sm">
              No, scarta
            </Button>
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
            <Button
              variant={ttsEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              className="gap-1.5"
            >
              {ttsEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              {ttsEnabled ? "Attiva" : "Disattiva"}
            </Button>
          </div>
          {ttsEnabled && (
            <div className="flex gap-2">
              <Button
                variant={useClonedVoice ? "default" : "outline"}
                size="sm"
                onClick={() => setUseClonedVoice(true)}
                className="flex-1 text-xs"
              >
                🎙️ La mia voce
              </Button>
              <Button
                variant={!useClonedVoice ? "default" : "outline"}
                size="sm"
                onClick={() => setUseClonedVoice(false)}
                className="flex-1 text-xs"
              >
                🗣️ Altra voce
              </Button>
            </div>
          )}
        </div>

        <SavedChatsRegistry />
      </div>
    );
  }

  // Active chat state
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-primary">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <h3 className="font-display text-base font-semibold">{t('chat.title')}</h3>
          {isSpeaking && (
            <div className="flex items-center gap-1 text-xs text-primary">
              <Volume2 className="h-3 w-3 animate-pulse" />
              Parla...
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            onClick={() => setTtsEnabled(!ttsEnabled)}
            variant="ghost"
            size="sm"
            className="rounded-full"
            title={ttsEnabled ? "Disattiva voce" : "Attiva voce"}
          >
            {ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Button
            onClick={toggleVoice}
            variant={isVoiceActive ? "default" : "outline"}
            size="sm"
            className={`rounded-full gap-1.5 ${isVoiceActive ? 'animate-pulse' : ''}`}
          >
            {isVoiceActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            {isVoiceActive ? "In ascolto..." : "Microfono"}
          </Button>
          <Button
            onClick={requestCloseChat}
            variant="destructive"
            size="sm"
            className="rounded-full gap-1.5"
          >
            <PhoneOff className="h-4 w-4" />
            Chiudi
          </Button>
        </div>
      </div>

      {isVoiceActive && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Microfono attivo — Di' <strong>"Chiudi chat"</strong>, <strong>"Ciao"</strong> o <strong>"Fine"</strong> per terminare
        </div>
      )}

      {/* Voice mode indicator */}
      {ttsEnabled && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-secondary/50 text-xs text-muted-foreground">
          <span>Voce: {useClonedVoice ? "🎙️ La mia voce" : "🗣️ Altra voce"}</span>
          <button
            onClick={() => setUseClonedVoice(!useClonedVoice)}
            className="text-primary hover:underline"
          >
            Cambia
          </button>
        </div>
      )}

      <ChatMessages messages={messages} isLoading={isLoading} />

      <div className="flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.placeholder')}
          className="min-h-[60px] resize-none"
          disabled={isLoading}
        />
        <div className="flex flex-col gap-1">
          <Button
            onClick={toggleVoice}
            variant={isVoiceActive ? "destructive" : "outline"}
            className="h-auto flex-1"
            title={isVoiceActive ? "Disattiva microfono" : "Attiva microfono"}
          >
            {isVoiceActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            className="h-auto flex-1"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatWithSelf;
