import {
  useState, useEffect, useRef,
  KeyboardEvent, FormEvent,
} from "react";
import { useGemma3 } from "@/hooks/useGemma3";

const fmtSpeed = (tokEval?: number, ms?: number) => {
  if (!tokEval || !ms) return null;
  return `${Math.round(tokEval / (ms / 1000))} tok/s`;
};

const fmtDuration = (ms?: number) =>
  ms ? `${(ms / 1000).toFixed(1)}s` : null;

const timeAgo = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return "ora";
  if (diff < 3600) return `${Math.floor(diff / 60)}m fa`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h fa`;
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
};

const STARTERS = [
  { icon: "✍️", text: "Riassumi questo testo in 5 punti" },
  { icon: "💡", text: "Spiega come funziona la diffusione" },
  { icon: "🌍", text: "Traduci in inglese formale" },
  { icon: "📋", text: "Scrivi una email professionale" },
  { icon: "🧮", text: "Risolvi questo problema step-by-step" },
  { icon: "🔍", text: "Analizza i pro e i contro di..." },
];

const GemmaIcon = ({ size = 20, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 2L8 8H4l4 4-2 6 6-3 6 3-2-6 4-4h-4L12 2z"
      fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="1.5"
      strokeLinejoin="round" />
    <path d="M12 6l-2 4H7l2.5 2.5L8 16l4-2 4 2-1.5-3.5L17 10h-3L12 6z"
      fill="currentColor" fillOpacity=".4" />
  </svg>
);

interface Gemma3ChatProps {
  ollamaUrl?: string;
}

export default function Gemma3Chat({ ollamaUrl = "http://localhost:11434" }: Gemma3ChatProps) {
  const g = useGemma3(ollamaUrl);

  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempDraft, setTempDraft] = useState(g.temperature);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    g.checkOllama();
    g.loadDbModels();
    g.listSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [g.messages]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || g.isLoading) return;
    const text = input.trim();
    setInput("");
    await g.sendMessage(text);
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const statusDot =
    g.isOnline === true ? "bg-emerald-400 shadow-[0_0_6px_theme(colors.emerald.400)]" :
      g.isOnline === false ? "bg-red-400" :
        "bg-muted-foreground animate-pulse";

  const statusText =
    g.isOnline === true ? "Online" :
      g.isOnline === false ? "Offline" : "Verifica...";

  return (
    <div className="flex flex-col h-[70vh] bg-card text-card-foreground rounded-xl border border-border overflow-hidden">

      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <aside className="fixed z-30 left-0 top-0 w-72 h-full flex flex-col bg-card border-r border-border shadow-xl">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-sm">
                <GemmaIcon size={18} className="text-white" />
              </div>
              <div>
                <div className="font-bold text-sm">Gemma 3</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`w-2 h-2 rounded-full ${statusDot}`} />
                  <span className="text-xs text-muted-foreground font-mono">{statusText}</span>
                </div>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="ml-auto text-muted-foreground hover:text-foreground p-1">✕</button>
            </div>

            <select
              value={g.selectedModel}
              onChange={e => g.setSelectedModel(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-border bg-secondary text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {g.installedGemma3.length > 0 ? (
                g.installedGemma3.map(m => <option key={m.name} value={m.name}>{m.name}</option>)
              ) : (
                g.dbModels.map(m => <option key={m.name} value={m.name}>{m.display_name}</option>)
              )}
            </select>

            <button
              onClick={() => { g.newSession(); setSidebarOpen(false); }}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium transition-colors"
            >
              <span className="text-lg leading-none">+</span> Nuova Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {g.sessions.length === 0 ? (
              <div className="text-center text-xs text-muted-foreground py-8">Nessuna sessione</div>
            ) : (
              g.sessions.map(sess => (
                <button
                  key={sess.id}
                  onClick={() => { g.loadSession(sess.id); setSidebarOpen(false); }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-start justify-between gap-2 ${g.activeSession?.id === sess.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary text-foreground"}`}
                >
                  <span className="truncate flex-1">{sess.title}</span>
                  <span className="text-xs text-muted-foreground shrink-0 mt-0.5">{timeAgo(sess.updated_at)}</span>
                </button>
              ))
            )}
          </div>

          <div className="p-3 border-t border-border flex gap-2">
            <button onClick={() => setSettingsOpen(true)} className="flex-1 text-xs text-muted-foreground hover:text-foreground py-1.5 rounded-lg hover:bg-secondary transition-colors flex items-center justify-center gap-1.5">
              <span>⚙</span> Impostazioni
            </button>
            <button onClick={g.checkOllama} className="flex-1 text-xs text-muted-foreground hover:text-foreground py-1.5 rounded-lg hover:bg-secondary transition-colors flex items-center justify-center gap-1.5">
              <span>↺</span> Reconnect
            </button>
          </div>
        </aside>
      )}

      {/* Topbar */}
      <header className="flex items-center gap-3 px-4 py-3 bg-card border-b border-border shrink-0">
        <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <GemmaIcon size={16} className="text-emerald-500 shrink-0" />
          <span className="text-sm font-medium truncate">{g.activeSession?.title ?? "Gemma 3 Local"}</span>
          <span className="text-xs font-mono text-muted-foreground hidden sm:block shrink-0">{g.selectedModel}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-2 h-2 rounded-full ${statusDot}`} />
          <span className="text-xs text-muted-foreground">{statusText}</span>
        </div>
        {g.messages.length > 0 && (
          <button onClick={g.clearChat} className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-secondary transition-colors">
            ✕ Clear
          </button>
        )}
      </header>

      {/* Offline banner */}
      {g.isOnline === false && (
        <div className="bg-destructive/10 border-b border-destructive/30 px-4 py-2.5 flex items-center gap-3 shrink-0">
          <span className="text-destructive text-sm">⚠</span>
          <div className="text-sm text-destructive flex-1">
            Ollama non raggiungibile.{" "}
            <code className="bg-destructive/10 px-1.5 py-0.5 rounded text-xs font-mono">ollama serve</code>
            {" "}poi{" "}
            <button onClick={g.checkOllama} className="underline font-medium hover:no-underline">riprova</button>
          </div>
        </div>
      )}

      {/* Not installed banner */}
      {g.isOnline === true && !g.isGemmaInstalled && (
        <div className="bg-yellow-500/10 border-b border-yellow-500/30 px-4 py-2.5 shrink-0">
          <p className="text-sm text-yellow-700 dark:text-yellow-400">
            Gemma 3 non installato. Esegui:{" "}
            <code className="bg-yellow-500/10 px-2 py-0.5 rounded font-mono text-xs">ollama pull gemma3:1b</code>
          </p>
        </div>
      )}

      {/* Error */}
      {g.error && (
        <div className="mx-4 mt-3 px-4 py-3 bg-destructive/10 border border-destructive/30 rounded-xl text-sm text-destructive shrink-0">
          ⚠ {g.error}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {g.messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-6 max-w-lg mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
                <GemmaIcon size={32} className="text-white" />
              </div>
              <h2 className="text-xl font-bold mb-1">Gemma 3</h2>
              <p className="text-sm text-muted-foreground">
                AI locale Google · {g.selectedModel} · privato e gratuito
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
              {STARTERS.map(s => (
                <button
                  key={s.text}
                  onClick={() => setInput(s.text)}
                  className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 text-left text-sm text-muted-foreground transition-all group"
                >
                  <span className="text-base shrink-0 mt-0.5">{s.icon}</span>
                  <span className="group-hover:text-foreground">{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-5">
            {g.messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const isLast = i === g.messages.length - 1;
              const showCursor = isLast && g.isStreaming && !isUser;

              return (
                <div key={msg.id ?? i} className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"} items-end`}>
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shrink-0 mb-1">
                      <GemmaIcon size={13} className="text-white" />
                    </div>
                  )}
                  {isUser && (
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 mb-1">
                      <span className="text-primary-foreground text-xs font-bold">Tu</span>
                    </div>
                  )}
                  <div className={`max-w-[80%] flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
                    <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${isUser ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-secondary text-secondary-foreground rounded-bl-sm"}`}>
                      <span className="whitespace-pre-wrap break-words">{msg.content}</span>
                      {showCursor && <span className="inline-block w-0.5 h-4 bg-emerald-500 ml-0.5 align-middle animate-pulse" />}
                    </div>
                    {!isUser && !g.isStreaming && msg.duration_ms && (
                      <div className="flex items-center gap-2 px-1">
                        {fmtDuration(msg.duration_ms) && <span className="text-xs text-muted-foreground font-mono">{fmtDuration(msg.duration_ms)}</span>}
                        {fmtSpeed(msg.tokens_eval, msg.duration_ms) && <span className="text-xs text-muted-foreground font-mono">{fmtSpeed(msg.tokens_eval, msg.duration_ms)}</span>}
                        {msg.tokens_eval && <span className="text-xs text-muted-foreground font-mono">{msg.tokens_eval.toLocaleString()} tok</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} className="h-1" />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="shrink-0 bg-card border-t border-border px-4 py-3">
        <form onSubmit={handleSend} className="max-w-2xl mx-auto">
          <div className={`flex items-end gap-2 px-4 py-3 rounded-2xl border transition-all bg-card ${g.isStreaming || !g.isOnline ? "border-border" : "border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"}`}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder={
                g.isOnline === false ? "Ollama offline…" :
                  !g.isGemmaInstalled ? "Installa gemma3:1b prima…" :
                    "Scrivi un messaggio… (Invio per inviare)"
              }
              disabled={(g.isLoading && !g.isStreaming) || g.isOnline === false}
              rows={1}
              className="flex-1 resize-none bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground min-h-[24px] max-h-[160px] leading-6 disabled:opacity-50"
            />
            {g.isStreaming ? (
              <button type="button" onClick={g.stopGeneration} className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition-colors">
                <span className="block w-3 h-3 bg-destructive rounded-sm" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() || g.isLoading || g.isOnline === false || !g.isGemmaInstalled}
                className={`shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all ${input.trim() && g.isOnline === true && g.isGemmaInstalled ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm" : "bg-secondary text-muted-foreground cursor-not-allowed"}`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            )}
          </div>
          <p className="text-center text-xs text-muted-foreground mt-2">
            Shift+Invio per andare a capo · I dati rimangono sul tuo dispositivo
          </p>
        </form>
      </div>

      {/* Settings modal */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setSettingsOpen(false)}>
          <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5 border border-border" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Impostazioni Gemma 3</h2>
              <button onClick={() => setSettingsOpen(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary">✕</button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Modello</label>
              <select
                value={g.selectedModel}
                onChange={e => g.setSelectedModel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {g.dbModels.map(m => (
                  <option key={m.name} value={m.name}>{m.display_name} — {m.min_ram_gb}GB RAM min{m.is_default ? " ★" : ""}</option>
                ))}
              </select>
              {g.installedGemma3.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {g.installedGemma3.map(m => (
                    <button key={m.name} onClick={() => g.setSelectedModel(m.name)}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-mono transition-colors ${g.selectedModel === m.name ? "bg-primary/10 border-primary/30 text-primary" : "bg-secondary border-border text-muted-foreground hover:border-primary/30"}`}>
                      ✓ {m.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {g.dbModels.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Modelli Gemma 3 via Ollama</label>
                <div className="space-y-1.5">
                  {g.dbModels.map(m => {
                    const inst = g.installedGemma3.some(i => i.name === m.name);
                    return (
                      <div key={m.name} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${inst ? "bg-primary/5 border border-primary/20" : "bg-secondary border border-border"}`}>
                        <div>
                          <span className="font-semibold">{m.display_name}</span>
                          <span className="text-muted-foreground ml-2">{m.size_gb}GB · RAM {m.min_ram_gb}GB+</span>
                          {m.vision && <span className="ml-1.5 text-teal-600">📷 vision</span>}
                        </div>
                        {inst ? <span className="text-primary font-semibold">✓ Installato</span> : <code className="font-mono text-muted-foreground">ollama pull {m.name}</code>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Temperature</label>
                <span className="text-sm font-mono text-primary font-bold">{tempDraft}</span>
              </div>
              <input type="range" min={0} max={1} step={0.05} value={tempDraft}
                onChange={e => setTempDraft(parseFloat(e.target.value))}
                onMouseUp={() => g.setTemperature(tempDraft)}
                onTouchEnd={() => g.setTemperature(tempDraft)}
                className="w-full accent-primary" />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Preciso</span><span>Creativo</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">System Prompt</label>
              <textarea rows={3} value={g.systemPrompt} onChange={e => g.setSystemPrompt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed" />
            </div>

            <button onClick={() => setSettingsOpen(false)} className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium transition-colors">
              Salva e chiudi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}