import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import { useOpenClawGateway, type OpenClawConfig } from "@/hooks/useOpenClawGateway";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Send, RotateCcw, WifiOff, Loader2 } from "lucide-react";

// 🦞 Lobster SVG icon
const LobsterIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M12 3c-1 0-2 .5-2.5 1.5L8 7H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h1l1 3a3 3 0 0 0 3 2h4a3 3 0 0 0 3-2l1-3h1a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3L14.5 4.5A2.5 2.5 0 0 0 12 3Z" />
    <circle cx="9" cy="9" r=".8" fill="currentColor" />
    <circle cx="15" cy="9" r=".8" fill="currentColor" />
    <path d="M5 9 3 7M5 11l-2 2M19 9l2-2M19 11l2 2" />
  </svg>
);

interface ClawbotChatProps extends OpenClawConfig {
  title?: string;
}

export default function ClawbotChat({ title = "🦞 Clawbot", ...gatewayConfig }: ClawbotChatProps) {
  const [enabled, setEnabled] = useState(false);
  const { status, messages, error, sendMessage, resetSession } = useOpenClawGateway({ ...gatewayConfig, enabled });

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isConnected = status === "connected";
  const isConnecting = status === "connecting" || status === "authenticating";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isSending || !isConnected) return;
    const text = input.trim();
    setInput("");
    setIsSending(true);
    try {
      await sendMessage(text);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-secondary/30">
        <LobsterIcon className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium flex-1">{title}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground">{enabled ? "Attiva" : "Ferma"}</span>
          <Switch checked={enabled} onCheckedChange={setEnabled} className="scale-75" />
        </div>
        {enabled && (
          <>
            <span className="text-[10px] uppercase tracking-wider">
              {status === "error" ? (
                <span className="text-destructive">errore</span>
              ) : isConnecting ? (
                <span className="text-accent-foreground">connessione…</span>
              ) : isConnected ? (
                <span className="text-primary">online</span>
              ) : (
                <span className="text-muted-foreground">offline</span>
              )}
            </span>
            <div className={`w-2 h-2 rounded-full ${
              status === "error" ? "bg-destructive" :
              isConnecting ? "bg-accent animate-pulse" :
              isConnected ? "bg-primary shadow-[0_0_6px_hsl(var(--primary))]" :
              "bg-muted-foreground"
            }`} />
            {isConnected && (
              <Button variant="ghost" size="sm" onClick={resetSession} className="h-6 w-6 p-0">
                <RotateCcw className="h-3 w-3" />
              </Button>
            )}
          </>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-2 mt-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
          <WifiOff className="h-3 w-3 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px] max-h-[300px]">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
            <LobsterIcon className="h-6 w-6" />
            <span className="text-xs">
              {isConnected ? "Nessun messaggio" : isConnecting ? "Connessione al Gateway…" : "Gateway non raggiungibile"}
            </span>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
              {msg.role !== "user" && (
                <div className="w-6 h-6 rounded-full bg-primary flex-shrink-0 mt-1 flex items-center justify-center">
                  <LobsterIcon className="h-3 w-3 text-primary-foreground" />
                </div>
              )}
              <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : msg.role === "system"
                  ? "bg-muted text-muted-foreground rounded-bl-sm"
                  : "bg-secondary text-foreground rounded-bl-sm border border-border"
              } ${msg.aborted ? "opacity-60" : ""}`}>
                <span className="whitespace-pre-wrap">{msg.content}</span>
                {msg.aborted && <span className="block text-[9px] text-destructive mt-1">⚠ interrotto</span>}
                <span className={`block text-[9px] mt-1 ${msg.role === "user" ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                  {formatTime(msg.ts)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input */}
      <div className="flex gap-2 p-2 border-t border-border bg-secondary/20">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isConnected ? "Scrivi un messaggio…" : "In attesa del Gateway…"}
          disabled={!isConnected || isSending}
          className="flex-1 text-sm"
        />
        <Button
          size="sm"
          onClick={handleSend}
          disabled={!isConnected || isSending || !input.trim()}
        >
          {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
