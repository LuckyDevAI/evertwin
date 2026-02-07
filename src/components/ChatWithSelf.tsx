import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Bot, User, Loader2, Sparkles, Mic, MicOff, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const ChatWithSelf = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();

  const toggleMic = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Non supportato", description: "Il tuo browser non supporta il riconoscimento vocale.", variant: "destructive" });
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "it-IT";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev ? prev + " " + transcript : transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [isListening, toast]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await supabase.functions.invoke("chat-with-self", {
        body: { messages: [...messages, userMessage] },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: response.data.content,
      };
      setMessages((prev) => [...prev, assistantMessage]);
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
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-center mb-2">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-primary mb-1.5">
          <Sparkles className="h-5 w-5 text-primary-foreground" />
        </div>
        <h3 className="font-display text-lg font-semibold">{t('chat.title')}</h3>
        <p className="text-sm text-muted-foreground">
          {t('chat.description')}
        </p>
      </div>

      {/* Chat Messages */}
      <div className="h-[300px] overflow-y-auto border border-border rounded-xl p-4 space-y-4 bg-secondary/20">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Bot className="h-12 w-12 mb-3 opacity-50" />
            <p className="text-sm text-center">
              {t('chat.empty')}<br />
              {t('chat.empty.hint')}
            </p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-xl px-4 py-2 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
              {message.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4 text-primary-foreground" />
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
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.placeholder')}
          className="min-h-[60px] resize-none"
          disabled={isLoading}
        />
        <div className="flex flex-col gap-1">
          <Button
            onClick={toggleMic}
            variant={isListening ? "destructive" : "outline"}
            className="h-auto flex-1"
            title="Attiva il microfono"
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="h-auto flex-1"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Save conversation prompt */}
      {messages.length > 0 && !isLoading && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-secondary/30">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Vuoi salvare questa Chiacchierata?</span>
          </div>
          <ContentPrivacyMenu
            contentId={`chat-${Date.now()}`}
            onEdit={() => {}}
            onAdd={() => {
              toast({ title: "Salvata", description: "Chiacchierata salvata con successo." });
            }}
            onDelete={() => {
              setMessages([]);
              toast({ title: "Cancellata", description: "Chiacchierata cancellata." });
            }}
          />
        </div>
      )}
    </div>
  );
};

export default ChatWithSelf;
