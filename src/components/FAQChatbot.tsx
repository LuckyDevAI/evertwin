import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { HelpCircle, Send, Loader2, ThumbsUp, ThumbsDown, Sparkles, MessageCircle, ChevronDown, Check } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import AIConsentGate from "@/components/AIConsentGate";
import ContactForm from "@/components/ContactForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FaqMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  conversationId?: string;
  feedback?: boolean | null;
}

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  usage_count: number;
}

const FAQChatbot = () => {
  const [messages, setMessages] = useState<FaqMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [faqEntries, setFaqEntries] = useState<FaqEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [showSupport, setShowSupport] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadFaqEntries();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadFaqEntries = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("faq-chat", {
        body: { action: "list" },
      });
      if (!error && data?.entries) {
        setFaqEntries(data.entries);
      }
    } catch (e) {
      console.error("Error loading FAQ:", e);
    }
  };

  const askQuestion = async (question: string) => {
    if (!question.trim()) return;

    // Apple 5.1.1(i): explicit consent before sending data to third-party AI
    const { ensureAIConsent } = await import("@/lib/aiConsent");
    const consent = await ensureAIConsent();
    if (!consent) {
      toast.error("Consenso AI necessario per ricevere risposte. Puoi attivarlo dalle impostazioni.");
      return;
    }

    setShowSuggestions(false);
    setInput("");

    const userMsg: FaqMessage = { role: "user", content: question.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("faq-chat", {
        body: { action: "ask", question: question.trim() },
      });

      if (error) throw error;

      const assistantMsg: FaqMessage = {
        role: "assistant",
        content: data.answer,
        conversationId: data.conversationId,
        feedback: null,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e: any) {
      console.error("FAQ error:", e);
      toast.error(e.message || "Errore nella risposta");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Mi dispiace, c'è stato un errore. Riprova tra poco." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sendFeedback = async (index: number, wasHelpful: boolean) => {
    const msg = messages[index];
    if (!msg.conversationId) return;

    try {
      await supabase.functions.invoke("faq-chat", {
        body: { action: "feedback", conversationId: msg.conversationId, wasHelpful },
      });

      setMessages((prev) =>
        prev.map((m, i) => (i === index ? { ...m, feedback: wasHelpful } : m))
      );

      toast.success(wasHelpful ? "Grazie per il feedback positivo!" : "Grazie, miglioreremo!");
    } catch {
      toast.error("Errore nel salvataggio del feedback");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(input);
  };

  const defaultSuggestions = [
    "Come funziona il Gemello AGI?",
    "Come posso fare un backup dei miei dati?",
    "Come aggiungo un erede?",
    "Quali piani di abbonamento ci sono?",
    "Come funziona la clonazione vocale?",
    
    "Chi siamo?",
    "Come posso contattarvi?",
  ];

  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const conversationContext = messages
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Utente" : "Gemello digitale"}: ${m.content}`)
    .join("\n\n");

  const suggestions = faqEntries.length > 0
    ? [...faqEntries.slice(0, 6).map((e) => e.question), "Chi siamo?", "Come posso contattarvi?"]
    : defaultSuggestions;

  return (
    <AIConsentGate featureName="F.A.Q. intelligente">
    <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-primary glow-primary mb-3">
          <HelpCircle className="h-7 w-7 text-primary-foreground" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-1">
          <h3 className="font-display text-xl font-semibold">F.A.Q. Intelligente</h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
            <Check className="h-3 w-3" />
            AI attiva
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Dimmi cosa devo fare e io lo faccio...
        </p>
      </div>

      {/* Chat Area */}
      <div
        ref={scrollRef}
        className="h-[400px] overflow-y-auto space-y-3 p-3 rounded-xl bg-secondary/30 border border-border"
      >
        {messages.length === 0 && showSuggestions && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Sparkles className="h-4 w-4" />
              Domande suggerite
            </div>
            <div className="grid gap-2">
              {suggestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => askQuestion(q)}
                  className="text-left text-sm p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors border border-transparent hover:border-primary/20"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-md"
                  : "bg-secondary text-foreground rounded-bl-md"
              }`}
            >
              {msg.role === "assistant" ? (
                <div className="space-y-2">
                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                    {msg.content}
                  </div>
                  {msg.conversationId && msg.feedback === null && (
                    <div className="flex items-center gap-2 pt-2 border-t border-border/30">
                      <span className="text-xs text-muted-foreground">Utile?</span>
                      <button
                        onClick={() => sendFeedback(i, true)}
                        className="p-1 rounded hover:bg-primary/20 transition-colors"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => sendFeedback(i, false)}
                        className="p-1 rounded hover:bg-destructive/20 transition-colors"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  {msg.feedback !== null && msg.feedback !== undefined && (
                    <div className="text-xs text-muted-foreground pt-1">
                      {msg.feedback ? "👍 Grazie!" : "👎 Miglioreremo!"}
                    </div>
                  )}
                </div>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-secondary rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Scrivi la tua domanda..."
          disabled={loading}
          maxLength={500}
          className="flex-1"
        />
        <Button type="submit" disabled={loading || !input.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </form>

      {/* Escalation all'assistenza */}
      {messages.length > 0 && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => setShowSupport(true)}>
            <MessageCircle className="h-4 w-4 mr-2" />
            Non ho risolto — scrivi all'assistenza
          </Button>
        </div>
      )}

      <Dialog open={showSupport} onOpenChange={setShowSupport}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Scrivi all'assistenza</DialogTitle>
            <DialogDescription>
              Il messaggio arriva a support@mailcripty.com con la conversazione appena fatta, così non devi ripetere tutto.
            </DialogDescription>
          </DialogHeader>
          <ContactForm
            target="support"
            defaultSubject={lastQuestion ? `Assistenza: ${lastQuestion.slice(0, 120)}` : "Richiesta di assistenza"}
            context={conversationContext}
            onSent={() => setShowSupport(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Learning indicator */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Sparkles className="h-3 w-3" />
        Auto-apprendimento attivo — miglioro con ogni feedback
      </div>
    </div>
    </AIConsentGate>
  );
};

export default FAQChatbot;
