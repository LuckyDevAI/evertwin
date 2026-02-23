import { useState, useEffect, useRef, KeyboardEvent } from "react";
import { useLmStudio } from "@/hooks/useLmStudio";
import { Button } from "@/components/ui/button";
import { Bot, Send, Square, Plus, MessageSquare, AlertCircle, RefreshCw } from "lucide-react";

const STARTERS = [
  "Spiegami come funziona la quantum computing",
  "Scrivi un componente React con TypeScript",
  "Analizza i pro e contro di Deno vs Node",
  "Crea una query SQL per trovare duplicati",
];

interface LmStudioChatProps {
  lmstudioUrl?: string;
  systemPrompt?: string;
}

export default function LmStudioChat({
  lmstudioUrl = "http://localhost:1234",
  systemPrompt = "Sei un assistente AI locale, utile, preciso e conciso.",
}: LmStudioChatProps) {
  const {
    messages, conversations, activeConversation,
    models, selectedModel, isLoading, isStreaming, error, isOnline,
    setSelectedModel, loadModels, loadConversations,
    newConversation, loadConversation, sendMessage, stopStreaming, clearChat,
  } = useLmStudio({ lmstudioUrl, defaultSystemPrompt: systemPrompt });

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadModels();
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-3">
      {/* Status bar */}
      <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-border bg-secondary/30">
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline === true ? "bg-green-500 shadow-[0_0_6px_theme(colors.green.500)]" :
              isOnline === false ? "bg-red-500" : "bg-muted-foreground"
            }`}
          />
          <span className="text-muted-foreground">
            {isOnline === true ? "LM Studio Online" : isOnline === false ? "Offline" : "Verifica..."}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="text-xs bg-secondary border border-border rounded px-2 py-1 text-foreground"
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
          >
            {models.length === 0 && <option value="">Nessun modello</option>}
            {models.map(m => (
              <option key={m.id} value={m.id}>{m.id}</option>
            ))}
          </select>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={loadModels}>
            <RefreshCw className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Conversations + New Chat */}
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => newConversation()}>
          <Plus className="h-3 w-3" /> Nuova Chat
        </Button>
        {conversations.length > 0 && (
          <select
            className="flex-1 text-xs bg-secondary border border-border rounded px-2 py-1.5 text-foreground truncate"
            value={activeConversation?.id || ""}
            onChange={e => e.target.value && loadConversation(e.target.value)}
          >
            <option value="">Seleziona chat...</option>
            {conversations.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* Offline banner */}
      {isOnline === false && (
        <div className="p-2 rounded-lg border border-orange-500/30 bg-orange-500/10 text-xs text-orange-400 flex items-center gap-2">
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>
            LM Studio non raggiungibile · Avvia l'app e carica un modello, poi{" "}
            <button className="underline" onClick={loadModels}>riprova</button>
          </span>
        </div>
      )}

      {error && (
        <div className="p-2 rounded-lg border border-destructive/30 bg-destructive/10 text-xs text-destructive">
          ⚠ {error}
        </div>
      )}

      {/* Messages */}
      <div className="max-h-[350px] overflow-y-auto space-y-3 p-2 rounded-lg border border-border bg-background/50">
        {messages.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <Bot className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">AI locale, privata, gratuita</p>
            <div className="flex flex-wrap gap-1.5 justify-center mt-2">
              {STARTERS.map(s => (
                <button
                  key={s}
                  className="px-2.5 py-1 text-[10px] rounded-full border border-border bg-secondary/50 text-muted-foreground hover:bg-secondary transition-colors"
                  onClick={() => { setInput(s); textareaRef.current?.focus(); }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-6 h-6 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center shrink-0">
                  <Bot className="h-3 w-3 text-green-400" />
                </div>
              )}
              <div
                className={`max-w-[80%] px-3 py-2 rounded-xl text-sm whitespace-pre-wrap break-words ${
                  msg.role === "user"
                    ? "bg-primary/20 border border-primary/30 text-primary-foreground"
                    : "bg-secondary border border-border text-foreground"
                }`}
              >
                {msg.content}
                {isStreaming && i === messages.length - 1 && msg.role === "assistant" && (
                  <span className="inline-block w-1.5 h-3.5 bg-green-400 ml-0.5 animate-pulse align-middle" />
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-6 h-6 rounded bg-primary/30 flex items-center justify-center shrink-0">
                  <MessageSquare className="h-3 w-3 text-primary" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 items-end">
        <textarea
          ref={textareaRef}
          className="flex-1 bg-secondary border border-border rounded-lg text-sm text-foreground px-3 py-2 resize-none outline-none focus:ring-1 focus:ring-primary min-h-[40px] max-h-[120px]"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={isOnline === false ? "LM Studio offline..." : "Scrivi un messaggio..."}
          disabled={isLoading && !isStreaming}
          rows={1}
        />
        {isStreaming ? (
          <Button variant="destructive" size="sm" onClick={stopStreaming} className="shrink-0">
            <Square className="h-3 w-3 mr-1" /> Stop
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isOnline === false}
            className="shrink-0"
          >
            <Send className="h-3 w-3 mr-1" /> Invia
          </Button>
        )}
      </div>
    </div>
  );
}
