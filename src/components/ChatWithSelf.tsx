import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Bot, Sparkles, Mic, MicOff, PhoneOff, Volume2, VolumeX, Smile, Briefcase, Flame, GraduationCap, Pause, Square, Loader2, UserCircle, RefreshCw, BookOpen, MessageCircle, Trash2, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";
import { useQueryClient } from "@tanstack/react-query";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import ChatMessages from "@/components/chat/ChatMessages";
import SavedChatsRegistry from "@/components/SavedChatsRegistry";
import { useTTS } from "@/hooks/useTTS";
import { useVoiceClone } from "@/hooks/useVoiceClone";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { speakWithTwinVoice } from "@/lib/twinVoice";
import { extractMemorizeCommand, buildTwinNote } from "@/lib/twinNotes";
import TwinNotesPanel from "@/components/chat/TwinNotesPanel";
import AITransparencyNotice from '@/components/AITransparencyNotice';
import FreeTwinVoicePicker from '@/components/FreeTwinVoicePicker';
import { hasCloudVoiceAccess } from '@/lib/freeTwinVoice';
import { useCloudVoiceAccess } from '@/hooks/useCloudVoiceAccess';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[];
}

// ── OrbVisual ─────────────────────────────────────────────────────────────────
type AgentState = "idle" | "listening" | "thinking" | "speaking";

function OrbVisual({ state }: { state: AgentState }) {
  const stateColors: Record<AgentState, string> = {
    idle: "bg-muted",
    listening: "bg-primary",
    thinking: "bg-accent",
    speaking: "bg-chart-4",
  };
  return (
    <div className="relative flex items-center justify-center w-28 h-28 mx-auto select-none">
      {state !== "idle" && (
        <>
          <div className={`absolute w-full h-full rounded-full opacity-20 animate-ping ${stateColors[state]}`} />
          <div className={`absolute w-3/4 h-3/4 rounded-full opacity-30 animate-ping [animation-delay:200ms] ${stateColors[state]}`} />
        </>
      )}
      <div className={`relative z-10 w-16 h-16 rounded-full shadow-2xl transition-all duration-700 flex items-center justify-center ${stateColors[state]}`}>
        {state === "idle" && <Mic className="w-6 h-6 text-muted-foreground" />}
        {state === "listening" && (
          <div className="flex gap-1 items-end h-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-1 rounded-full bg-primary-foreground animate-bounce" style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 100}ms` }} />
            ))}
          </div>
        )}
        {state === "thinking" && <Loader2 className="w-6 h-6 text-accent-foreground animate-spin" />}
        {state === "speaking" && <Volume2 className="w-6 h-6 text-chart-4 animate-pulse" />}
      </div>
    </div>
  );
}

// ── Conversation type for history ─────────────────────────────────────────────
interface StoredConversation {
  id: string;
  title: string | null;
  created_at: string;
  message_count: number;
}

const CLOSE_PHRASES = [
  "chiudi chat", "chiudi la chat", "termina chat", "termina la chat",
  "riattacco", "riattacca", "ti richiamo dopo",
];

const PERSONALITIES = [
  { key: "synthetic", label: "⚡ Sintetico", icon: Smile },
  { key: "my_personality", label: "🪞 Mia Personalità", icon: Smile },
  { key: "friendly", label: "😊 Amichevole", icon: Smile },
  { key: "formal", label: "👔 Formale", icon: Briefcase },
  { key: "ironic", label: "😏 Ironico", icon: Flame },
  { key: "motivational", label: "💪 Motivazionale", icon: GraduationCap },
  { key: "poetic", label: "🎶 Poetico", icon: GraduationCap },
  { key: "philosophical", label: "🧠 Filosofico", icon: GraduationCap },
  { key: "coatto", label: "🤌 Coatto", icon: Flame },
] as const;

const QUICK_SUGGESTIONS = [
  "Come stai oggi?",
  "Raccontami un ricordo bello",
  "Cosa pensi del futuro?",
  "Dammi un consiglio",
  "Cosa ti rende felice?",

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
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [useClonedVoice, setUseClonedVoice] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [personality, setPersonality] = useState("synthetic");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isReinstructing, setIsReinstructing] = useState(false);
  const [unreadInfo, setUnreadInfo] = useState<{ hasUnread: boolean; totalNew: number; categories: { category: string; newItems: number }[] } | null>(null);
  const [autoReinstructDone, setAutoReinstructDone] = useState(false);
  const [reinstructFrequency, setReinstructFrequency] = useState<7 | 30>(() => {
    const saved = localStorage.getItem('reinstructFrequency');
    return saved === '30' ? 30 : 7;
  });
  // New: voice/text mode + orb + conversation history
  const [mode, setMode] = useState<"voice" | "text">("text");
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [conversations, setConversations] = useState<StoredConversation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const pendingMessagesRef = useRef<Message[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speakPlayIdRef = useRef(0);
  const lastProcessedRef = useRef("");
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const kokoroTTS = useTTS();
  const voiceClone = useVoiceClone();
  const { allowed: cloudVoiceAllowed } = useCloudVoiceAccess();
  const hasCloneProfile = voiceClone.activeProfile !== null;

  // Advanced STT hook (replaces manual SpeechRecognition)
  const stt = useSpeechRecognition({
    language: "it-IT",
    continuous: true,
    interimResults: true,
    autoRestart: true,
  });

  const isVoiceActive = stt.state.status === "listening";

  // Check for unread data on mount + load saved conversations
  useEffect(() => {
    checkUnreadData();
    loadConversations();
    return () => {
      stt.abort();
      speakPlayIdRef.current++;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      kokoroTTS.stop();
    };
  }, []);

  const CATEGORY_LABELS: Record<string, string> = {
    stories: "storie", music: "musica", sport: "sport", work: "lavoro",
    saved_chats: "chat salvate", stt_transcripts: "trascrizioni vocali",
    videos: "video", reminders: "promemoria", routines: "routine", social_links: "social", twin_notes: "pensieri memorizzati",
  };

  const checkUnreadData = useCallback(async () => {
    try {
      const response = await supabase.functions.invoke("chat-with-self", {
        body: { checkUnread: true },
      });
      if (!response.error && response.data) {
        setUnreadInfo({
          hasUnread: response.data.hasUnread,
          totalNew: response.data.totalNew,
          categories: response.data.unreadCategories || [],
        });
      }
    } catch (e) {
      console.warn("Check unread error:", e);
    }
  }, []);

  // Load saved conversations list (from twin-chat)
  const loadConversations = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke("twin-chat", {
        body: { action: "list" },
      });
      if (!error && data?.conversations) {
        setConversations(data.conversations);
      }
    } catch (e) { console.warn("Load conversations error:", e); }
  }, []);

  const loadConversation = useCallback(async (convId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("twin-chat", {
        body: { action: "load", conversationId: convId },
      });
      if (!error && data?.messages) {
        setMessages(data.messages.map((m: any) => ({
          role: m.role,
          content: m.content,
        })));
        setChatActive(true);
        setShowHistory(false);
      }
    } catch (e) {
      toast({ title: "Errore", description: "Impossibile caricare la conversazione.", variant: "destructive" });
    }
  }, [toast]);

  const deleteConversation = useCallback(async (convId: string) => {
    try {
      await supabase.functions.invoke("twin-chat", {
        body: { action: "delete", conversationId: convId },
      });
      setConversations(prev => prev.filter(c => c.id !== convId));
      toast({ title: "Conversazione eliminata" });
    } catch (e) {
      toast({ title: "Errore", variant: "destructive" });
    }
  }, [toast]);

  // Auto-select first clone profile if available
  useEffect(() => {
    if (voiceClone.state.profiles.length > 0 && !voiceClone.state.activeProfileId) {
      voiceClone.selectProfile(voiceClone.state.profiles[0].id);
    }
  }, [voiceClone.state.profiles]);

  // Accumulated voice input buffer (for "FINE" trigger pattern)
  const voiceInputBufferRef = useRef<string>("");

  // Process speech: send automatically after 2 seconds of silence
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isVoiceActive) return;
    const finalSegments = stt.state.segments.filter(s => s.isFinal);
    if (finalSegments.length > 0) {
      const lastSegment = finalSegments[finalSegments.length - 1];
      if (lastSegment.id !== lastProcessedRef.current) {
        lastProcessedRef.current = lastSegment.id;
        const transcript = lastSegment.text.trim();
        if (transcript) {
          if (CLOSE_PHRASES.some(p => transcript.toLowerCase().includes(p))) {
            voiceInputBufferRef.current = "";
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            requestCloseChat();
            return;
          }
          voiceInputBufferRef.current = voiceInputBufferRef.current
            ? `${voiceInputBufferRef.current} ${transcript}`
            : transcript;
        }
      }
    }
    // Any new speech (final or interim) restarts the 2-second silence timer
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      if (stt.state.interimTranscript?.trim()) return;
      const fullMessage = voiceInputBufferRef.current.trim();
      voiceInputBufferRef.current = "";
      if (fullMessage) sendMessage(fullMessage);
    }, 2000);
  }, [stt.state.segments, stt.state.interimTranscript]);

  useEffect(() => () => { if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current); }, []);

  // Split long replies into speakable chunks (speak-reminder accepts max 1000 chars)
  const splitTextIntoChunks = useCallback((text: string, maxLen = 900): string[] => {
    const clean = text.trim();
    if (clean.length <= maxLen) return [clean];
    const chunks: string[] = [];
    let rest = clean;
    while (rest.length > maxLen) {
      let cut = maxLen;
      // prefer ending at sentence boundary within the window
      const window = rest.slice(0, maxLen);
      const sentenceEnd = Math.max(
        window.lastIndexOf(". "),
        window.lastIndexOf("! "),
        window.lastIndexOf("? "),
        window.lastIndexOf("\n"),
      );
      if (sentenceEnd > maxLen * 0.4) cut = sentenceEnd + 1;
      else {
        const space = window.lastIndexOf(" ");
        if (space > maxLen * 0.4) cut = space;
      }
      chunks.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push(rest);
    return chunks.filter(c => c.length > 0);
  }, []);

  const speakText = useCallback(async (text: string) => {
    if (!ttsEnabled) return;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    if (window.speechSynthesis?.speaking) { window.speechSynthesis.cancel(); }
    kokoroTTS.stop();
    if (isVoiceActive) {
      stt.pause();
    }
    setIsSpeaking(true);

    // Playback token: a newer speakText call invalidates older loops
    const playId = ++speakPlayIdRef.current;

    const onDone = () => {
      if (playId !== speakPlayIdRef.current) return;
      setIsSpeaking(false);
      if (isVoiceActive) { stt.resume(); }
    };

    const chunks = splitTextIntoChunks(text);
    if (!(await hasCloudVoiceAccess())) {
      if (playId !== speakPlayIdRef.current) return;
      const result = await speakWithTwinVoice(text, { context: 'self', onEnded: onDone, onError: onDone });
      if (!result.usedDeviceVoice && !result.audio) onDone();
      return;
    }
    // Indice del primo chunk non ancora pronunciato: evita ripetizioni nei fallback
    let nextIndex = 0;

    // 1) Voce clonata sul cloud (ElevenLabs) collegata all'account
    if (useClonedVoice) {
      let cloudOk = true;
      try {
        for (let i = 0; i < chunks.length; i++) {
          if (playId !== speakPlayIdRef.current) return; // interrotto
          const chunk = chunks[i];
          const played = await new Promise<boolean>((resolve) => {
            speakWithTwinVoice(chunk, {
              context: 'self',
              onEnded: () => resolve(true),
              onError: () => resolve(false),
              // La chat ha già il proprio ripiego: evita due voci sovrapposte.
              allowDeviceVoice: false,
            }).then((result) => {
              if (result.audio) audioRef.current = result.audio;
              else resolve(false); // nessun audio: fallback
            }).catch(() => resolve(false));
          });
          if (!played) { cloudOk = false; break; }
          nextIndex = i + 1;
        }
        if (cloudOk) {
          onDone();
          return;
        }
        console.warn("Voce cloud non disponibile, provo il profilo locale.");
      } catch (e) {
        console.warn("Voce cloud non disponibile, uso profilo locale:", e);
      }
    }

    const remaining = chunks.slice(nextIndex);
    if (remaining.length === 0) { onDone(); return; }

    // 2) Profilo vocale locale registrato
    if (useClonedVoice && hasCloneProfile) {
      try {
        for (const chunk of remaining) {
          if (playId !== speakPlayIdRef.current) return;
          await voiceClone.speakWithClone(chunk);
        }
        onDone();
        return;
      } catch {
        console.warn("VoiceClone fallback to Kokoro");
      }
    }

    // 3) Motore standard: Kokoro TTS (locale, offline, nessun costo API)
    try {
      await kokoroTTS.speak(remaining.join(" "));
      onDone();
    } catch (e) {
      console.warn("Kokoro fallback to browser TTS:", e);
      onDone();
    }
  }, [ttsEnabled, useClonedVoice, isVoiceActive, hasCloneProfile]);


  // Auto ri-istruzione when unread data detected
  useEffect(() => {
    if (!unreadInfo?.hasUnread || autoReinstructDone || isReinstructing) return;
    if (unreadInfo.totalNew <= 0) return;

    setAutoReinstructDone(true);
    const catDesc = unreadInfo.categories.map(c => `${c.newItems} ${CATEGORY_LABELS[c.category] || c.category}`).join(", ");

    (async () => {
      setIsReinstructing(true);
      toast({
        title: "🧠 Nuovi dati rilevati!",
        description: `Trovati ${unreadInfo.totalNew} nuovi elementi (${catDesc}). Ri-istruzione automatica...`,
      });

      try {
        const response = await supabase.functions.invoke("chat-with-self", {
          body: {
            messages: [{ role: "user", content: `Ho aggiunto nuovi dati: ${catDesc}. Rileggi tutto e dimmi cosa hai imparato di nuovo su di me.` }],
            personality,
          },
        });

        if (response.error) throw new Error(response.error.message);

        setChatActive(true);
        setMessages([
          { role: "user", content: `🔄 Auto ri-istruzione (${unreadInfo.totalNew} nuovi elementi: ${catDesc})` },
          { role: "assistant", content: response.data.content },
        ]);

        speakText(response.data.content);
        setUnreadInfo(null);
        toast({ title: "Gemello aggiornato! 🧠", description: `Ho appreso ${unreadInfo.totalNew} nuovi elementi.` });
      } catch (error: any) {
        console.error("Auto reinstruct error:", error);
        toast({ title: "Errore", description: error.message || "Errore nella ri-istruzione.", variant: "destructive" });
      } finally {
        setIsReinstructing(false);
      }
    })();
  }, [unreadInfo, autoReinstructDone, isReinstructing]);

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

    const thought = extractMemorizeCommand(text);
    if (thought) {
      setInput("");
      setMessages(prev => [...prev, { role: "user", content: text.trim() }]);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("not signed in");
        const note = buildTwinNote(thought);
        const { error } = await supabase.from("twin_notes").insert({ ...note, user_id: user.id });
        if (error) throw error;
        const reply = `🧠 Memorizzato: ${note.title} (${note.file_name})`;
        setMessages(prev => [...prev, { role: "assistant", content: reply }]);
        if (ttsEnabled) speakText(`Memorizzato: ${note.title}`);
      } catch (e) {
        console.error("Memorizza error:", e);
        toast({ title: t('common.error'), description: "Non sono riuscito a memorizzare il pensiero.", variant: "destructive" });
      }
      return;
    }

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
    stt.abort();
    speakPlayIdRef.current++;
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

  // Ri-istruisci: sync IndexedDB transcripts to Supabase + reload context
  const handleReinstruct = useCallback(async () => {
    setIsReinstructing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Sync any IndexedDB transcripts to Supabase
      try {
        const { listTranscripts } = await import("@/utils/transcriptStore");
        const localTranscripts = await listTranscripts();
        if (localTranscripts.length > 0) {
          for (const t of localTranscripts) {
            const fullText = t.segments.map((s: any) => s.text).join(" ");
            if (fullText.trim().length > 10) {
              await supabase.from("stt_transcripts").upsert({
                id: t.id,
                user_id: user.id,
                content: fullText.trim().slice(0, 5000),
                language: t.language,
                duration_seconds: Math.round(t.duration),
                word_count: t.wordCount,
              }, { onConflict: "id" });
            }
          }
        }
      } catch (e) {
        console.warn("No local transcripts to sync:", e);
      }

      // Force a fresh context load by sending a special re-instruct message
      const response = await supabase.functions.invoke("chat-with-self", {
        body: {
          messages: [{ role: "user", content: "Ri-istruisciti: rileggi tutti i miei dati (storie, ricordi, conversazioni, trascrizioni, lavoro, musica, sport) e dimmi un breve riassunto di quello che sai di me." }],
          personality,
        },
      });

      if (response.error) throw new Error(response.error.message);

      setChatActive(true);
      setMessages([
        { role: "user", content: "🔄 Ri-istruisci il gemello" },
        { role: "assistant", content: response.data.content },
      ]);

      if (ttsEnabled) {
        speakText(response.data.content);
      }

      toast({ title: "Gemello ri-istruito! 🧠", description: "Ho riletto tutti i tuoi dati e aggiornato la mia conoscenza." });
    } catch (error: any) {
      console.error("Reinstruct error:", error);
      toast({ title: "Errore", description: error.message || "Impossibile ri-istruire il gemello.", variant: "destructive" });
    } finally {
      setIsReinstructing(false);
    }
  }, [personality, ttsEnabled, speakText, toast]);

  useEffect(() => {
    if (autoStartVoice) { startVoiceSession(); onVoiceStarted?.(); }
  }, [autoStartVoice]);

  const startVoiceSession = useCallback(() => {
    if (!stt.state.isSupported) {
      toast({ title: "Non supportato", description: "Il tuo browser non supporta il riconoscimento vocale.", variant: "destructive" });
      return;
    }
    setChatActive(true);
    setMode("voice");
    setTtsEnabled(true);
    setUseClonedVoice(true);
    lastProcessedRef.current = "";
    stt.clearTranscript();
    stt.start();

  }, [toast, stt]);

  const stopVoice = useCallback(() => { stt.stop(); }, [stt]);
  const toggleVoice = useCallback(() => { if (isVoiceActive) { stopVoice(); } else { startVoiceSession(); } }, [isVoiceActive, stopVoice, startVoiceSession]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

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
            <ContentPrivacyMenu contentId={`chat-save-${Date.now()}`} onDelete={discardConversation} />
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

  if (showNotes) {
    return <TwinNotesPanel onBack={() => setShowNotes(false)} />;
  }

  // History panel
  if (showHistory) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-2">
          <Button variant="ghost" size="sm" onClick={() => setShowHistory(false)}>← Indietro</Button>
          <h3 className="font-display text-base font-semibold">Conversazioni salvate</h3>
          <Button variant="outline" size="sm" className="ml-auto gap-1" onClick={() => { setShowHistory(false); setMessages([]); setChatActive(false); }}>
            <Plus className="h-3 w-3" /> Nuova
          </Button>
        </div>
        <ScrollArea className="max-h-[400px]">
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

  // Inactive state
  if (!chatActive) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-primary">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold">{t('chat.title')}</h3>
              <p className="text-xs whitespace-pre-line" style={{color: '#FFD700'}}>{t('chat.description')}</p>
            </div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => setShowNotes(true)}>
              <BookOpen className="h-3.5 w-3.5" /> Pensieri
            </Button>
            <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => { loadConversations(); setShowHistory(true); }}>
              <MessageCircle className="h-3.5 w-3.5" /> Cronologia
            </Button>
          </div>
        </div>

        {/* Personality selector */}
        <AITransparencyNotice />
        <AITransparencyNotice audio />
        <FreeTwinVoicePicker />
        <div className="p-3 rounded-lg border border-border bg-card space-y-2">
          <span className="text-sm font-medium">🎭 Personalità Gemello AGI</span>
          <Select value={personality} onValueChange={setPersonality}>
            <SelectTrigger className="w-full text-sm">
              <SelectValue placeholder="Scegli personalità…" />
            </SelectTrigger>
            <SelectContent>
              {PERSONALITIES.map(p => (
                <SelectItem key={p.key} value={p.key}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
          {ttsEnabled && cloudVoiceAllowed && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Button variant={useClonedVoice ? "default" : "outline"} size="sm" onClick={() => setUseClonedVoice(true)} className="flex-1 text-xs">🎙️ La mia voce</Button>
                <Button variant={!useClonedVoice ? "default" : "outline"} size="sm" onClick={() => setUseClonedVoice(false)} className="flex-1 text-xs">🗣️ Altra voce</Button>
              </div>
              {useClonedVoice && (
                <div className="flex items-center gap-2 text-[10px] font-mono px-2">
                  <UserCircle className="h-3 w-3 text-muted-foreground" />
                  {hasCloneProfile ? (
                    <span className="text-primary">Profilo: {voiceClone.activeProfile!.name}</span>
                  ) : (
                    <span className="text-muted-foreground">Nessun profilo — crea uno in VoiceClone</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Ri-istruisci il Gemello Periodicamente */}
        <div className={`p-3 rounded-lg border space-y-3 ${unreadInfo?.hasUnread ? 'border-primary bg-primary/10 animate-pulse' : 'border-primary/20 bg-primary/5'}`}>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Re-istruisci il tuo Gemello Periodicamente</span>
            {unreadInfo?.hasUnread && (
              <span className="ml-auto text-xs font-bold text-primary bg-primary/20 px-2 py-0.5 rounded-full">
                {unreadInfo.totalNew} nuovi
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {unreadInfo?.hasUnread
              ? `Nuovi dati da apprendere: ${unreadInfo.categories.map(c => `${c.newItems} ${CATEGORY_LABELS[c.category] || c.category}`).join(", ")}`
              : `Ogni ${reinstructFrequency} giorni il tuo Gemello AGI si aggiorna con gli ultimi dati non ancora introiettati.`}
          </p>

          {/* Frequency swipe toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Ogni:</span>
            <div className="flex rounded-full bg-secondary p-0.5 gap-0.5">
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  onClick={() => {
                    setReinstructFrequency(days);
                    localStorage.setItem('reinstructFrequency', String(days));
                  }}
                  className={`px-3 py-0.5 rounded-full text-xs font-medium transition-all ${
                    reinstructFrequency === days
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {days} giorni
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleReinstruct}
            disabled={isReinstructing}
            variant="outline"
            size="sm"
            className="w-full gap-2"
          >
            {isReinstructing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Rilettura in corso...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                🧠 Forza la rilettura di tutti i dati <span className="text-muted-foreground text-[10px]">(preferibilmente di notte)</span>
              </>
            )}
          </Button>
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
        <div className="ml-auto flex items-center gap-1">
          {isSpeaking && (
            <span className="text-xs text-primary flex items-center gap-1">
              <Volume2 className="h-3 w-3 animate-pulse" /> Legge...
            </span>
          )}
          {/* Voice / Text mode toggle */}
          <div className="flex rounded-full bg-secondary p-0.5 gap-0.5">
            {(["text", "voice"] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} className={`px-3 py-0.5 rounded-full text-[10px] font-medium transition-all ${mode === m ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
                {m === "voice" ? "🎙 Voce" : "⌨️ Testo"}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={() => { loadConversations(); setShowHistory(true); }} className="text-xs px-2">
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Orb visual (voice mode) */}
      <AITransparencyNotice />
      <AITransparencyNotice audio />
      <FreeTwinVoicePicker />
      {mode === "voice" && (
        <button type="button" onClick={toggleVoice} aria-label={isVoiceActive ? "Ferma microfono" : "Parla"} className="block mx-auto rounded-full">
          <OrbVisual state={isVoiceActive ? "listening" : isSpeaking ? "speaking" : isLoading ? "thinking" : "idle"} />
        </button>
      )}

      {/* Personality quick selector */}
      <div className="flex items-center gap-2 px-2">
        <span className="text-muted-foreground shrink-0 text-xs">🎭</span>
        <Select value={personality} onValueChange={setPersonality}>
          <SelectTrigger className="flex-1 h-7 text-xs">
            <SelectValue placeholder="Personalità…" />
          </SelectTrigger>
          <SelectContent>
            {PERSONALITIES.map(p => (
              <SelectItem key={p.key} value={p.key} className="text-xs">
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isVoiceActive && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          Microfono attivo — rispondo dopo 2 secondi di silenzio
          {stt.state.interimTranscript && (
            <span className="ml-auto text-muted-foreground italic truncate max-w-[150px]">
              {stt.state.interimTranscript}
            </span>
          )}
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
            <Button onClick={() => { speakPlayIdRef.current++; kokoroTTS.stop(); if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; } setIsSpeaking(false); }} variant="destructive" size="sm" className="gap-1.5 rounded-full">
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
