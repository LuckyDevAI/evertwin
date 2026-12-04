import { useState, useRef, useEffect } from "react";
import { Send, Loader2, BookOpenCheck, Trash2, Check, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import AIConsentGate from "@/components/AIConsentGate";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Come fare per rinnovare la carta d'identità?",
  "Come fare per risparmiare sulla bolletta del gas?",
  "Come fare per togliere una macchia di vino?",
  "Come fare per fare il passaporto?",
  "Come fare per cambiare residenza?",
  "Come fare per cucinare la carbonara perfetta?",
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/howto-chat`;

// Codice di riconoscimento vocale per ogni lingua dell'app
const SPEECH_LANG: Record<string, string> = {
  it: "it-IT", en: "en-GB", "en-us": "en-US", es: "es-ES", fr: "fr-FR", de: "de-DE",
  pt: "pt-PT", nl: "nl-NL", pl: "pl-PL", sv: "sv-SE", da: "da-DK", no: "nb-NO", fi: "fi-FI",
};

const HowToChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Microfono in basso a sinistra: detta la domanda con la voce (Web Speech API, zero costi)
  const { currentLanguage } = useLanguage();
  const speechLang = SPEECH_LANG[currentLanguage] ?? "it-IT";
  const speech = useSpeechRecognition({ language: speechLang, continuous: false, autoRestart: false });
  const [voiceError, setVoiceError] = useState("");
  const handledTranscript = useRef("");
  const listening = speech.state.status === "listening" || speech.state.status === "processing";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Quando il parlato è definitivo, la frase finisce nel campo di scrittura
  useEffect(() => {
    const transcript = speech.state.transcript.trim();
    if (!transcript || handledTranscript.current === transcript) return;
    handledTranscript.current = transcript;
    speech.stop();
    setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
  }, [speech.state.transcript, speech.stop]);

  const toggleVoice = () => {
    setVoiceError("");
    if (listening) { speech.stop(); return; }
    if (!speech.state.isSupported) {
      setVoiceError("Microfono non disponibile su questo dispositivo. Puoi scrivere la domanda.");
      return;
    }
    handledTranscript.current = "";
    speech.start();
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        throw new Error("Devi accedere al tuo account per usare questa funzione.");
      }
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Errore ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) upsert(c);
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }
    } catch (e: any) {
      toast({ title: "Errore", description: e.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AIConsentGate featureName="Come fare per...">
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <BookOpenCheck className="h-6 w-6" style={{ color: "rgb(5, 255, 3)" }} />
        <h2 className="text-xl font-bold">Come fare per...</h2>
        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
          <Check className="h-3 w-3" />
          AI attiva
        </span>
      </div>
      <p className="text-sm text-muted-foreground">
        Chiedi come fare qualsiasi cosa! Guide pratiche da wikiHow, Aranzulla e altri siti di riferimento.
      </p>

      {messages.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              className="text-left text-sm p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
            >
              💡 {s}
            </button>
          ))}
        </div>
      )}

      <div className="h-[350px] overflow-y-auto border border-border rounded-xl p-4 space-y-3 bg-secondary/20">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-xl px-4 py-2 text-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-foreground"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex justify-start">
            <div className="bg-secondary rounded-xl px-4 py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2 items-start">
        <Button
          type="button"
          size="icon"
          variant={listening ? "default" : "outline"}
          onClick={toggleVoice}
          className="h-10 w-10 shrink-0"
          aria-label={listening ? "Ferma ascolto" : "Parla invece di scrivere"}
          aria-pressed={listening}
          title={listening ? "Ferma ascolto" : "Parla invece di scrivere"}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Come fare per..."
          className="min-h-[44px] max-h-[100px] resize-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
        />
        <Button onClick={() => sendMessage(input)} disabled={isLoading || !input.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
        {messages.length > 0 && (
          <Button variant="outline" size="icon" onClick={() => setMessages([])}>
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div role="status" aria-live="polite" className="text-xs text-muted-foreground min-h-[16px]">
        {voiceError || speech.state.error || (listening ? (speech.state.interimTranscript || "In ascolto…") : "")}
      </div>
    </div>
    </AIConsentGate>
  );
};

export default HowToChat;
