import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/hooks/useLanguage";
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
  const { t, currentLanguage } = useLanguage();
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
      toast.error(t("faq.chat.consent"));
      return;
    }

    setShowSuggestions(false);
    setInput("");

    const userMsg: FaqMessage = { role: "user", content: question.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("faq-chat", {
        body: { action: "ask", question: question.trim(), language: currentLanguage },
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
      const detail = e?.context?.json
        ? await e.context.json().catch(() => null)
        : null;
      const message = detail?.error || t("faq.chat.error");
      toast.error(message);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: detail?.error || t("faq.chat.retry") },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sendFeedback = async (index: number, wasHelpful: boolean) => {
    const msg = messages[index];
    if (!msg?.conversationId) return;

    try {
      await supabase.functions.invoke("faq-chat", {
        body: { action: "feedback", conversationId: msg.conversationId, wasHelpful, language: currentLanguage },
      });

      setMessages((prev) =>
        prev.map((m, i) => (i === index ? { ...m, feedback: wasHelpful } : m))
      );

      toast.success(wasHelpful ? t("faq.chat.positive") : t("faq.chat.negative"));
    } catch {
      toast.error(t("faq.chat.feedbackError"));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(input);
  };

  const defaultSuggestions = [1, 2, 3, 4, 5, 6, 7].map((index) => t(`faq.s${index}`));

  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const conversationContext = messages
    .slice(-6)
    .map((m) => `${m.role === "user" ? t("faq.chat.user") : t("faq.chat.twin")}: ${m.content}`)
    .join("\n\n");

  const suggestions = currentLanguage === "it" && faqEntries.length > 0
    ? [...faqEntries.slice(0, 6).map((e) => e.question), t("faq.s6"), t("faq.s7")]
    : defaultSuggestions;

  return (
    <AIConsentGate featureName={t("faq.chat.feature")} transparencyMessage={t("faq.chat.transparency")}>
    <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-primary glow-primary mb-3">
          <HelpCircle className="h-7 w-7 text-primary-foreground" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-1">
          <h3 className="font-display text-xl font-semibold">{t("faq.chat.title")}</h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
            <Check className="h-3 w-3" />
            {t("faq.chat.active")}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("faq.chat.intro")}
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
              {t("faq.chat.suggested")}
            </div>
            <div className="grid gap-2">
              {suggestions.map((q, i) => (
                <Button
                  variant="ghost"
                  key={i}
                  onClick={() => askQuestion(q)}
                  className="h-auto justify-start whitespace-normal text-left text-sm p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors border border-transparent hover:border-primary/20"
                >
                  {q}
                </Button>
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
                      <span className="text-xs text-muted-foreground">{t("faq.chat.useful")}</span>
                      <Button variant="ghost" size="icon" aria-label={t("faq.chat.yes")}
                        onClick={() => sendFeedback(i, true)}
                        className="p-1 rounded hover:bg-primary/20 transition-colors"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={t("faq.chat.no")}
                        onClick={() => sendFeedback(i, false)}
                        className="p-1 rounded hover:bg-destructive/20 transition-colors"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                  {msg.feedback !== null && msg.feedback !== undefined && (
                    <div className="text-xs text-muted-foreground pt-1">
                      {msg.feedback ? t("faq.chat.thanks") : t("faq.chat.improve")}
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
          placeholder={t("faq.chat.placeholder")}
          disabled={loading}
          maxLength={500}
          className="flex-1"
        />
        <Button aria-label={t("faq.chat.send")} type="submit" disabled={loading || !input.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </form>

      {/* Escalation all'assistenza */}
      {messages.length > 0 && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => setShowSupport(true)}>
            <MessageCircle className="h-4 w-4 mr-2" />
            {t("faq.chat.escalate")}
          </Button>
        </div>
      )}

      <Dialog open={showSupport} onOpenChange={setShowSupport}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("faq.chat.support")}</DialogTitle>
            <DialogDescription>
              {t("faq.chat.supportDescription")}
            </DialogDescription>
          </DialogHeader>
          <ContactForm
            target="support"
            defaultSubject={lastQuestion ? `${t("faq.chat.subjectPrefix")} ${lastQuestion.slice(0, 120)}` : t("faq.chat.subject")}
            context={conversationContext}
            onSent={() => setShowSupport(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Learning indicator */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Sparkles className="h-3 w-3" />
        {t("faq.chat.learning")}
      </div>
    </div>
    </AIConsentGate>
  );
};

export default FAQChatbot;
