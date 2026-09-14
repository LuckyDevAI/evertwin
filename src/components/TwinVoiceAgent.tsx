import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Mic, Send, PhoneOff, Volume2, VolumeX,
  MessageCircle, Trash2, ChevronLeft, Plus, Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTTS } from "@/hooks/useTTS";
import { useVoiceClone } from "@/hooks/useVoiceClone";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ── Types ────────────────────────────────────────────────────────────────────

type AgentState = "idle" | "listening" | "thinking" | "speaking";

interface TwinMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string | null;
  created_at: string;
  message_count: number;
}

const TWIN_NAME = "Echo";

const PERSONALITIES = [
  { key: "synthetic", label: "⚡ Sintetico" },
  { key: "my_personality", label: "🪞 Mia Personalità" },
  { key: "friendly", label: "😊 Amichevole" },
  { key: "ironic", label: "😏 Ironico" },
  { key: "motivational", label: "💪 Motivazionale" },
  { key: "poetic", label: "🎶 Poetico" },
  { key: "philosophical", label: "🧠 Filosofico" },
  { key: "coatto", label: "🤌 Coatto" },
] as const;

const AI_MODELS = [
  { key: "auto", label: "🧠 Auto (Smart)" },
  { key: "gemini", label: "⚡ Gemini 3 Flash" },
  { key: "minimax-m2-her", label: "🎭 MiniMax M2-her" },
] as const;

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

// ── OrbVisual Component ──────────────────────────────────────────────────────

function OrbVisual({ state }: { state: AgentState }) {
  const stateColors: Record<AgentState, string> = {
    idle: "bg-muted",
    listening: "bg-primary",
    thinking: "bg-accent",
    speaking: "bg-chart-4",
  };

  return (
    <div className="relative flex items-center justify-center w-36 h-36 mx-auto select-none">
      {state !== "idle" && (
        <>
          <div className={`absolute w-full h-full rounded-full opacity-20 animate-ping ${stateColors[state]}`} />
          <div className={`absolute w-3/4 h-3/4 rounded-full opacity-30 animate-ping [animation-delay:200ms] ${stateColors[state]}`} />
        </>
      )}
      <div
        className={`relative z-10 w-20 h-20 rounded-full shadow-2xl transition-all duration-700 flex items-center justify-center ${stateColors[state]}`}
      >
        {state === "idle" && <Mic className="w-7 h-7 text-muted-foreground" />}
        {state === "listening" && (
          <div className="flex gap-1 items-end h-7">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="w-1.5 rounded-full bg-primary-foreground animate-bounce"
                style={{ height: `${10 + i * 5}px`, animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        )}
        {state === "thinking" && (
          <Loader2 className="w-7 h-7 text-accent-foreground animate-spin" />
        )}
        {state === "speaking" && (
          <Volume2 className="w-7 h-7 text-chart-4 animate-pulse" />
        )}
      </div>
    </div>
  );
}

// ── MessageBubble ────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: TwinMessage }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary flex-shrink-0 mr-2 mt-1 flex items-center justify-center text-[10px] font-bold text-primary-foreground uppercase">
          {TWIN_NAME[0]}
        </div>
      )}
      <div
        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-br-sm"
            : "bg-secondary text-foreground rounded-bl-sm border border-border"
        }`}
      >
        {msg.content}
        <div className={`text-[10px] mt-1 ${isUser ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
          {msg.timestamp.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function TwinVoiceAgent() {
  const [messages, setMessages] = useState<TwinMessage[]>([]);
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [personality, setPersonality] = useState("synthetic");
  const [aiModel, setAiModel] = useState("auto");
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastProcessedRef = useRef("");
  const { toast } = useToast();
  const kokoroTTS = useTTS();
  const voiceClone = useVoiceClone();
  const hasClone = voiceClone.activeProfile !== null;

  const stt = useSpeechRecognition({
    language: "it-IT",
    continuous: false,
    interimResults: true,
    autoRestart: false,
  });

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
    return () => { stt.abort(); kokoroTTS.stop(); };
  }, []);

  // Process final STT segments
  useEffect(() => {
    if (agentState !== "listening") return;
    const finals = stt.state.segments.filter(s => s.isFinal);
    if (finals.length === 0) return;
    const last = finals[finals.length - 1];
    if (last.text === lastProcessedRef.current) return;
    lastProcessedRef.current = last.text;
    const text = last.text.trim();
    if (text) {
      stt.stop();
      sendMessage(text);
    }
  }, [stt.state.segments, agentState]);

  const loadConversations = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("twin-chat", {
        body: { action: "list" },
      });
      if (!error && data?.conversations) {
        setConversations(data.conversations);
      }
    } catch (e) { console.warn("Load conversations error:", e); }
  };

  const loadConversation = async (convId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("twin-chat", {
        body: { action: "load", conversationId: convId },
      });
      if (!error && data?.messages) {
        setMessages(data.messages.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: new Date(m.created_at),
        })));
        setConversationId(convId);
        setShowHistory(false);
      }
    } catch (e) {
      toast({ title: "Errore", description: "Impossibile caricare la conversazione.", variant: "destructive" });
    }
  };

  const deleteConversation = async (convId: string) => {
    try {
      await supabase.functions.invoke("twin-chat", {
        body: { action: "delete", conversationId: convId },
      });
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (conversationId === convId) {
        setConversationId(null);
        setMessages([]);
      }
      toast({ title: "Conversazione eliminata" });
    } catch (e) {
      toast({ title: "Errore", variant: "destructive" });
    }
  };

  const newConversation = () => {
    setConversationId(null);
    setMessages([]);
    setShowHistory(false);
    setAgentState("idle");
  };

  // ── Speak text ──────────────────────────────────────────────────────────────

  const speakText = useCallback(async (text: string) => {
    if (!ttsEnabled) { setAgentState("idle"); return; }
    setAgentState("speaking");

    const onDone = () => setAgentState("idle");

    if (hasClone) {
      try {
        await voiceClone.speakWithClone(text.substring(0, 500));
        onDone();
        return;
      } catch { /* fallback */ }
    }

    try {
      await kokoroTTS.speak(text.substring(0, 500));
      onDone();
    } catch { onDone(); }
  }, [ttsEnabled, hasClone, voiceClone, kokoroTTS]);

  // ── Stream chat ─────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || agentState === "thinking") return;
    setError(null);

    const userMsg: TwinMessage = { id: uid(), role: "user", content: text.trim(), timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setAgentState("thinking");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Sessione scaduta, accedi di nuovo");

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/twin-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          message: text.trim(),
          conversationId,
          personality,
          model: aiModel,
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Errore di rete" }));
        throw new Error(errData.error || `Errore ${resp.status}`);
      }

      if (!resp.body) throw new Error("Nessun stream");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullReply = "";
      let gotConvId = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(jsonStr);

            // First SSE event contains conversationId
            if (!gotConvId && parsed.conversationId) {
              setConversationId(parsed.conversationId);
              gotConvId = true;
              continue;
            }

            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullReply += content;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: fullReply } : m);
                }
                return [...prev, { id: uid(), role: "assistant", content: fullReply, timestamp: new Date() }];
              });
            }
          } catch { /* partial JSON */ }
        }
      }

      // Speak the full reply
      if (fullReply.trim()) {
        if (mode === "voice") {
          speakText(fullReply.trim());
        } else {
          setAgentState("idle");
        }
      } else {
        setAgentState("idle");
      }

      // Refresh conversation list
      loadConversations();

    } catch (e: any) {
      setError(e.message || "Errore sconosciuto");
      setAgentState("idle");
    }
  }, [conversationId, personality, aiModel, mode, speakText, agentState]);

  // ── Mic handling ────────────────────────────────────────────────────────────

  const handleMicPress = useCallback(() => {
    if (agentState === "idle") {
      kokoroTTS.stop();
      lastProcessedRef.current = "";
      stt.clearTranscript();
      stt.start();
      setAgentState("listening");
    } else if (agentState === "listening") {
      const finals = stt.state.segments.filter(s => s.isFinal);
      const text = finals.length > 0 ? finals[finals.length - 1].text.trim() : stt.state.interimTranscript.trim();
      stt.stop();
      if (text) sendMessage(text);
      else setAgentState("idle");
    } else if (agentState === "speaking") {
      kokoroTTS.stop();
      window.speechSynthesis?.cancel();
      setAgentState("idle");
    }
  }, [agentState, stt, sendMessage, kokoroTTS, voiceClone]);

  const handleTextSend = useCallback(() => {
    if (inputText.trim()) {
      sendMessage(inputText.trim());
      setInputText("");
    }
  }, [inputText, sendMessage]);

  const micLabel: Record<AgentState, string> = {
    idle: "Premi per parlare",
    listening: "Premi per inviare",
    thinking: "Elaboro…",
    speaking: "Premi per fermare",
  };

  // ── History view ────────────────────────────────────────────────────────────

  if (showHistory) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-2 mb-4">
          <Button variant="ghost" size="sm" onClick={() => setShowHistory(false)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h3 className="font-display text-base font-semibold">Conversazioni</h3>
          <Button variant="outline" size="sm" className="ml-auto gap-1" onClick={() => { newConversation(); }}>
            <Plus className="h-3 w-3" /> Nuova
          </Button>
        </div>

        <ScrollArea className="flex-1">
          {conversations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nessuna conversazione salvata</p>
          ) : (
            <div className="space-y-2">
              {conversations.map(c => (
                <div key={c.id} className="flex items-center gap-2 p-3 rounded-xl border border-border bg-card hover:bg-secondary/50 transition-colors">
                  <button className="flex-1 text-left" onClick={() => loadConversation(c.id)}>
                    <p className="text-sm font-medium truncate">{c.title || "Conversazione"}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString("it-IT")} · {c.message_count} msg
                    </p>
                  </button>
                  <Button variant="ghost" size="sm" onClick={() => deleteConversation(c.id)} className="text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    );
  }

  // ── Main UI ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
      {/* Header */}
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-1">Gemello AGI</p>
        <h1 className="text-xl font-display font-semibold">{TWIN_NAME}</h1>
      </div>

      {/* Top controls row */}
      <div className="flex items-center justify-between w-full px-2">
        <Button variant="ghost" size="sm" onClick={() => { setShowHistory(true); loadConversations(); }} className="gap-1 text-xs">
          <MessageCircle className="h-3.5 w-3.5" /> Cronologia
        </Button>
        <div className="flex rounded-full bg-secondary p-0.5 gap-0.5">
          {(["voice", "text"] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-4 py-1 rounded-full text-xs font-medium transition-all ${
                mode === m ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "voice" ? "🎙 Voce" : "⌨️ Testo"}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setTtsEnabled(!ttsEnabled)} className="gap-1 text-xs">
          {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {/* Personality & Model selectors */}
      <div className="w-full px-2 flex gap-2">
        <Select value={personality} onValueChange={setPersonality}>
          <SelectTrigger className="flex-1 text-sm">
            <SelectValue placeholder="Personalità…" />
          </SelectTrigger>
          <SelectContent>
            {PERSONALITIES.map(p => (
              <SelectItem key={p.key} value={p.key}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={aiModel} onValueChange={setAiModel}>
          <SelectTrigger className="w-[160px] text-sm">
            <SelectValue placeholder="Modello AI…" />
          </SelectTrigger>
          <SelectContent>
            {AI_MODELS.map(m => (
              <SelectItem key={m.key} value={m.key}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Messages area */}
      <div ref={scrollRef} className="w-full bg-secondary/30 backdrop-blur-sm border border-border rounded-2xl p-4 h-64 overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center mt-20">
            {mode === "voice" ? "Premi il microfono e inizia a parlare…" : "Scrivi un messaggio per iniziare…"}
          </p>
        ) : (
          messages.map(m => <MessageBubble key={m.id} msg={m} />)
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="text-destructive text-xs text-center bg-destructive/10 border border-destructive/30 rounded-xl px-4 py-2 w-full">
          ⚠️ {error}
        </div>
      )}

      {/* Voice UI */}
      {mode === "voice" && (
        <div className="flex flex-col items-center gap-3">
          <OrbVisual state={agentState} />

          {agentState === "listening" && stt.state.interimTranscript && (
            <p className="text-primary text-sm text-center italic px-4">
              "{stt.state.interimTranscript}"
            </p>
          )}

          <button
            onClick={handleMicPress}
            disabled={agentState === "thinking"}
            className={`px-8 py-3 rounded-full text-sm font-medium transition-all duration-300 ${
              agentState === "idle"
                ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                : agentState === "listening"
                ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground animate-pulse"
                : agentState === "speaking"
                ? "bg-secondary hover:bg-secondary/80 text-foreground"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            {micLabel[agentState]}
          </button>
        </div>
      )}

      {/* Text UI */}
      {mode === "text" && (
        <div className="flex gap-2 w-full">
          <Input
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleTextSend()}
            placeholder="Scrivi un messaggio…"
            disabled={agentState === "thinking"}
            className="flex-1"
          />
          <Button onClick={handleTextSend} disabled={!inputText.trim() || agentState === "thinking"} size="sm">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Bottom controls */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={newConversation} className="gap-1 text-xs rounded-full">
          <Plus className="h-3 w-3" /> Nuova chat
        </Button>
        {messages.length > 0 && (
          <Button variant="destructive" size="sm" onClick={newConversation} className="gap-1 text-xs rounded-full">
            <PhoneOff className="h-3 w-3" /> Fine
          </Button>
        )}
      </div>
    </div>
  );
}
