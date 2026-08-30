import { useState, useRef, useEffect, useCallback } from "react";
import { Scale, Send, Loader2, Trash2, User, Check, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import AIConsentGate from "@/components/AIConsentGate";
import AvvocatoCompare from "@/components/AvvocatoCompare";


interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Quali sono i diritti del consumatore in caso di prodotto difettoso?",
  "Come funziona il licenziamento per giusta causa?",
  "Quali sono i termini di prescrizione per un risarcimento danni?",
  "Cosa dice la legge sulla privacy (GDPR) in Italia?",
  "Come si impugna una multa stradale?",
  "Quali sono i diritti dell'inquilino in caso di sfratto?",
];

type Engine = "gemini" | "ornith";

type TokenStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "ok" }
  | { state: "error"; message: string; detail?: string };

const AvvocatoAI = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [engine, setEngine] = useState<Engine>("gemini");
  const [mode, setMode] = useState<"chat" | "compare">("chat");
  const [status, setStatus] = useState<TokenStatus>({ state: "idle" });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);


  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const checkEngine = useCallback(async (target: Engine) => {
    if (target !== "ornith") { setStatus({ state: "idle" }); return; }
    setStatus({ state: "checking" });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) { setStatus({ state: "error", message: "Accedi per usare Avvocato AI." }); return; }
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/avvocato-ai`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ healthcheck: true, engine: target }),
        }
      );
      const data = await resp.json().catch(() => null);
      if (data?.ok) setStatus({ state: "ok" });
      else setStatus({ state: "error", message: data?.error || `Errore ${resp.status}`, detail: data?.detail });
    } catch {
      setStatus({ state: "error", message: "Impossibile verificare il token (rete non disponibile)." });
    }
  }, []);

  useEffect(() => { checkEngine(engine); }, [engine, checkEngine]);


  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const { ensureAIConsent } = await import("@/lib/aiConsent");
    if (!(await ensureAIConsent())) {
      toast({ title: "Consenso AI necessario", description: "Attiva il consenso all'uso dell'AI per ricevere risposte." });
      return;
    }

    const userMsg: Message = { role: "user", content: trimmed };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setInput("");
    setIsLoading(true);

    let assistantSoFar = "";

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        toast({ title: "Accesso richiesto", description: "Effettua l'accesso per usare Avvocato AI.", variant: "destructive" });
        setIsLoading(false);
        return;
      }
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/avvocato-ai`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ messages: allMessages, engine }),
        }
      );


      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Errore" }));
        toast({ title: "Errore", description: err.error || `Errore ${resp.status}`, variant: "destructive" });
        setIsLoading(false);
        return;
      }

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsertAssistant = (chunk: string) => {
        assistantSoFar += chunk;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
          }
          return [...prev, { role: "assistant", content: assistantSoFar }];
        });
      };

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
            if (content) upsertAssistant(content);
          } catch { /* partial */ }
        }
      }

      // Flush remaining
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw || raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      console.error("avvocato-ai error:", e);
      toast({ title: "Errore", description: "Errore di connessione", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, engine]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <AIConsentGate featureName="Avvocato AI">
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center">
          <Scale className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">Avvocato AI</h2>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              <Check className="h-3 w-3" />
              AI attiva
            </span>
          </div>
          <p className="text-xs text-muted-foreground">Ricerca leggi italiane, sentenze e normativa</p>
          <div className="mt-1.5 inline-flex rounded-lg border border-border/60 overflow-hidden">
            {([
              { id: "gemini" as Engine, label: "Gemini" },
              { id: "ornith" as Engine, label: "Ornith 35B" },
            ]).map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setEngine(e.id)}
                className={`px-2.5 py-1 text-[10px] font-medium transition-colors ${
                  engine === e.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary/40 text-muted-foreground hover:bg-secondary"
                }`}
              >
                {e.label}
              </button>
            ))}
          </div>
          <div className="mt-1.5 ml-2 inline-flex rounded-lg border border-border/60 overflow-hidden align-middle">
            {([
              { id: "chat" as const, label: "Chat" },
              { id: "compare" as const, label: "Confronto" },
            ]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 text-[10px] font-medium transition-colors ${
                  mode === m.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary/40 text-muted-foreground hover:bg-secondary"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>


          {engine === "ornith" && status.state !== "idle" && (
            <div className="mt-1.5">
              {status.state === "checking" && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/60">
                  <Loader2 className="h-3 w-3 animate-spin" /> Verifica token HF...
                </span>
              )}
              {status.state === "ok" && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                  <Check className="h-3 w-3" /> HF_TOKEN valido — Ornith pronto
                </span>
              )}
              {status.state === "error" && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 max-w-md">
                  <div className="flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-destructive mt-[1px] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-destructive">{status.message}</p>
                      {status.detail && (
                        <p className="text-[10px] text-muted-foreground break-words mt-0.5">{status.detail}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => checkEngine("ornith")}
                        className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-foreground/80 hover:text-foreground underline underline-offset-2"
                      >
                        <RefreshCw className="h-3 w-3" /> Riprova
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            onClick={() => setMessages([])}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Disclaimer */}
      <div className="text-xs text-muted-foreground bg-secondary/30 rounded-lg px-3 py-2 border border-border/50">
        ⚖️ Strumento di ricerca e informazione giuridica. Non costituisce consulenza legale. Per questioni specifiche, consultare un avvocato.
      </div>

      {mode === "compare" ? (
        <AvvocatoCompare />
      ) : (
      <>
      {/* Messages */}
      <div className="h-[350px] overflow-y-auto border border-border rounded-xl p-4 space-y-4 bg-secondary/20">

        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-2">
            <Scale className="h-8 w-8 opacity-50" />
            <p className="text-xs text-center">Esempi:</p>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-md">
              {SUGGESTIONS.slice(0, 3).map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  className="text-[11px] px-2 py-1 rounded-full bg-secondary/50 hover:bg-secondary text-foreground transition-colors text-left"
                >
                  {s.length > 40 ? s.slice(0, 40) + "…" : s}
                </button>
              ))}
            </div>
          </div>

        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center flex-shrink-0">
                  <Scale className="h-4 w-4 text-white" />
                </div>
              )}
              <div className={`max-w-[85%] rounded-xl px-4 py-2 ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-foreground"
              }`}>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center flex-shrink-0">
              <Scale className="h-4 w-4 text-white" />
            </div>
            <div className="bg-secondary rounded-xl px-4 py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Chiedi informazioni su una legge, sentenza, normativa..."
          className="min-h-[88px] max-h-[240px] resize-none"
          rows={3}
        />
        <Button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isLoading}
          size="icon"
          className="flex-shrink-0 h-[88px] w-[44px]"
        >

          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
      </>
      )}

    </div>
    </AIConsentGate>
  );
};

export default AvvocatoAI;
