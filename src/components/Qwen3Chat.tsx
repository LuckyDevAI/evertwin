// ================================================================
// src/components/Qwen3Chat.tsx
//
// UI Chat per Qwen3 locale via Ollama.
// Design: carta avorio + inchiostro scuro + accenti ambra —
//         "taccuino del ricercatore" — light, editoriale, preciso.
// ================================================================

import {
  useState, useEffect, useRef,
  KeyboardEvent, CSSProperties
} from "react";
import { useQwen3 } from "@/hooks/useQwen3";

// ── Font injection ────────────────────────────────────────────────
const injectFontsAndStyles = () => {
  if (document.getElementById("qwen3-styles")) return;
  const el = document.createElement("style");
  el.id = "qwen3-styles";
  el.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=DM+Mono:wght@400;500&display=swap');

    .qwen3-root * { box-sizing: border-box; }
    .qwen3-root::-webkit-scrollbar { width: 5px; }
    .qwen3-root ::-webkit-scrollbar-track  { background: transparent; }
    .qwen3-root ::-webkit-scrollbar-thumb  { background: #d4b896; border-radius: 3px; }

    @keyframes qw-fadeup   { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
    @keyframes qw-blink    { 0%,100%{opacity:1} 50%{opacity:0} }
    @keyframes qw-pulse    { 0%,100%{opacity:.4} 50%{opacity:1} }
    @keyframes qw-spin     { to { transform: rotate(360deg) } }
    @keyframes qw-shimmer  {
      0%   { background-position: -400px 0 }
      100% { background-position:  400px 0 }
    }

    .qw-msg-enter  { animation: qw-fadeup .25s ease both; }
    .qw-cursor     { display:inline-block; width:8px; height:1.1em; background:#c17f2a;
                     vertical-align:middle; margin-left:2px; border-radius:1px;
                     animation: qw-blink .85s step-end infinite; }
    .qw-thinking-dots span {
      display:inline-block; width:5px; height:5px; border-radius:50%;
      background:#c17f2a; margin: 0 2px;
      animation: qw-pulse 1.2s ease infinite;
    }
    .qw-thinking-dots span:nth-child(2) { animation-delay:.2s }
    .qw-thinking-dots span:nth-child(3) { animation-delay:.4s }

    .qw-btn-send { transition: background .15s, transform .1s; }
    .qw-btn-send:hover:not(:disabled) { background: #a06820 !important; transform: translateY(-1px); }
    .qw-btn-send:active:not(:disabled) { transform: translateY(0); }

    .qw-sidebar-item:hover { background: #f5ede0 !important; }
    .qw-sidebar-item.active { background: #fdf0df !important; border-color: #e8c07a !important; }

    .qw-model-chip:hover { background: #f5ede0 !important; border-color: #d4b896 !important; }
    .qw-model-chip.active { background: #fff8ee !important; border-color: #c17f2a !important; color: #7a4f10 !important; }

    .qw-textarea:focus { border-color: #c17f2a !important; box-shadow: 0 0 0 3px rgba(193,127,42,.12) !important; }

    .qw-think-block { border-left: 3px solid #e8c07a; }

    .qw-tag {
      display: inline-block; font-family: 'DM Mono', monospace;
      font-size: 10px; padding: 2px 8px; border-radius: 20px;
      background: #fff8ee; border: 1px solid #e8c07a; color: #a06820;
    }
  `;
  document.head.appendChild(el);
};

// ── Color palette ─────────────────────────────────────────────────
const C = {
  bg:           "#faf7f2",
  bgSidebar:    "#f3ece0",
  bgInput:      "#ffffff",
  bgMsg:        "#ffffff",
  bgMsgUser:    "#1c1410",
  border:       "#e0d4c3",
  borderLight:  "#ede5d8",
  text:         "#1c1410",
  textMuted:    "#8a7560",
  textFaint:    "#b5a490",
  amber:        "#c17f2a",
  amberLight:   "#f5e6cb",
  amberDeep:    "#7a4f10",
  red:          "#c0392b",
  redLight:     "#fdf0ee",
  green:        "#2d7a4e",
  greenLight:   "#edf7f1",
};

// ── Prompt starters ───────────────────────────────────────────────
const STARTERS = [
  "Analizza la complessità di questo algoritmo...",
  "Spiega il pattern Repository in TypeScript",
  "Scrivi una query SQL ottimizzata per...",
  "Confronta approcci REST vs GraphQL",
  "Cosa sono i Deno Fresh Islands?",
];

// ── Helpers ───────────────────────────────────────────────────────

const fmtTokens = (n?: number) =>
  n ? `${n.toLocaleString()} tok` : "";

const fmtDuration = (ms?: number) =>
  ms ? `${(ms / 1000).toFixed(1)}s` : "";

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
};

// ── Sub-components ────────────────────────────────────────────────

function ThinkingBlock({ text, isStreaming }: { text: string; isStreaming: boolean }) {
  const [open, setOpen] = useState(false);
  if (!text && !isStreaming) return null;
  return (
    <div style={{ marginBottom: 10 }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          background: "transparent", border: "none", cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6,
          color: C.textMuted, fontSize: 12, fontFamily: "'DM Mono', monospace",
          padding: 0, marginBottom: open ? 8 : 0,
        }}
      >
        <span style={{
          display: "inline-block", width: 14, height: 14,
          borderRadius: "50%", border: `1.5px solid ${C.amber}`,
          color: C.amber, fontSize: 9, lineHeight: "12px", textAlign: "center",
        }}>
          {open ? "−" : "+"}
        </span>
        {isStreaming ? (
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            ragionamento in corso
            <span className="qw-thinking-dots">
              <span /><span /><span />
            </span>
          </span>
        ) : (
          <span>mostra ragionamento · {text.split(" ").length} parole</span>
        )}
      </button>
      {open && (
        <div
          className="qw-think-block"
          style={{
            padding: "10px 16px",
            background: "#fffcf5",
            borderRadius: "0 8px 8px 0",
            fontSize: 12.5,
            lineHeight: 1.7,
            color: C.textMuted,
            fontStyle: "italic",
            fontFamily: "'Lora', serif",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {text}
          {isStreaming && <span className="qw-cursor" />}
        </div>
      )}
    </div>
  );
}

function MessageBubble({ msg, isLast, isStreaming }: {
  msg: ReturnType<typeof useQwen3>["messages"][0];
  isLast: boolean;
  isStreaming: boolean;
}) {
  const isUser = msg.role === "user";
  const showCursor = isLast && isStreaming && !isUser && !msg.isThinking;

  return (
    <div
      className="qw-msg-enter"
      style={{
        display:        "flex",
        flexDirection:  isUser ? "row-reverse" : "row",
        alignItems:     "flex-start",
        gap:            12,
        maxWidth:       "100%",
      }}
    >
      {/* Avatar */}
      <div style={{
        width: 32, height: 32, borderRadius: isUser ? 8 : "50%",
        background: isUser ? C.bgMsgUser : C.amberLight,
        border: isUser ? "none" : `2px solid ${C.amber}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 12, fontWeight: 700,
        color: isUser ? "#f5e6cb" : C.amberDeep,
        flexShrink: 0,
        fontFamily: "'DM Mono', monospace",
      }}>
        {isUser ? "Tu" : "Q3"}
      </div>

      {/* Bubble */}
      <div style={{ maxWidth: "78%", minWidth: 40 }}>
        {/* Thinking block (assistant only) */}
        {!isUser && (
          <ThinkingBlock text={msg.thinking ?? ""} isStreaming={!!msg.isThinking} />
        )}

        {/* Content */}
        {(msg.content || isUser) && (
          <div style={{
            padding:      "10px 16px",
            borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
            background:   isUser ? C.bgMsgUser : C.bgMsg,
            border:       isUser ? "none" : `1px solid ${C.borderLight}`,
            color:        isUser ? "#f5e6cb" : C.text,
            fontSize:     14,
            lineHeight:   1.7,
            fontFamily:   "'Lora', serif",
            whiteSpace:   "pre-wrap",
            wordBreak:    "break-word",
            boxShadow:    isUser ? "none" : "0 1px 3px rgba(0,0,0,.05)",
          }}>
            {msg.content}
            {showCursor && <span className="qw-cursor" />}
          </div>
        )}

        {/* Stats */}
        {!isUser && !isStreaming && (msg.tokens_eval || msg.duration_ms) && (
          <div style={{
            display: "flex", gap: 8, marginTop: 5,
            fontSize: 11, color: C.textFaint,
            fontFamily: "'DM Mono', monospace",
          }}>
            {msg.tokens_eval && <span>{fmtTokens(msg.tokens_eval)}</span>}
            {msg.duration_ms && <span>{fmtDuration(msg.duration_ms)}</span>}
            {msg.tokens_eval && msg.duration_ms && (
              <span>{Math.round(msg.tokens_eval / (msg.duration_ms / 1000))} tok/s</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────

export default function Qwen3Chat() {
  injectFontsAndStyles();

  const qw = useQwen3();
  const [input,          setInput]          = useState("");
  const [showSettings,   setShowSettings]   = useState(false);
  const [ollamaUrlDraft, setOllamaUrlDraft] = useState("http://localhost:11434");

  const bottomRef  = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Init
  useEffect(() => {
    qw.loadSettings().then(() => {
      qw.checkOllama();
      qw.loadDbModels();
      qw.listSessions();
    });
  }, []);

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [qw.messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 180) + "px";
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || qw.isLoading) return;
    const t = input;
    setInput("");
    await qw.sendMessage(t);
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // Qwen3 models available in Ollama + DB
  const availableQwen3 = qw.ollamaModels.filter(m => m.startsWith("qwen3"));

  const sidebarStyle: CSSProperties = {
    width: 270, background: C.bgSidebar,
    borderRight: `1px solid ${C.border}`,
    display: "flex", flexDirection: "column",
    flexShrink: 0,
  };

  return (
    <div
      className="qwen3-root"
      style={{
        display: "flex", height: "100vh",
        background: C.bg, color: C.text,
        fontFamily: "'Lora', serif",
        overflow: "hidden",
      }}
    >
      {/* ─── Sidebar ───────────────────────────────────────────── */}
      <aside style={sidebarStyle}>

        {/* Logo */}
        <div style={{ padding: "20px 18px 14px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: C.bgMsgUser, display: "flex",
              alignItems: "center", justifyContent: "center",
            }}>
              <span style={{ color: C.amberLight, fontFamily: "'DM Mono', monospace", fontSize: 13, fontWeight: 700 }}>Q3</span>
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: -.3 }}>Qwen3 Local</div>
              <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'DM Mono', monospace" }}>
                <span style={{
                  display: "inline-block", width: 6, height: 6, borderRadius: "50%",
                  background: qw.isOnline === true ? C.green : qw.isOnline === false ? C.red : C.textFaint,
                  marginRight: 5, boxShadow: qw.isOnline === true ? `0 0 5px ${C.green}` : "none",
                  verticalAlign: "middle",
                }} />
                {qw.isOnline === true ? "Ollama online" : qw.isOnline === false ? "Ollama offline" : "Verifica..."}
              </div>
            </div>
          </div>

          {/* Model selector */}
          <div style={{ marginTop: 12 }}>
            {availableQwen3.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {availableQwen3.map(m => (
                  <span
                    key={m}
                    className={`qw-model-chip${qw.selectedModel === m ? " active" : ""}`}
                    onClick={() => qw.setSelectedModel(m)}
                    style={{
                      fontSize: 11, padding: "3px 10px", borderRadius: 20,
                      border: `1px solid ${C.border}`, cursor: "pointer",
                      color: C.textMuted, background: "transparent",
                      fontFamily: "'DM Mono', monospace",
                    }}
                  >
                    {m}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 11, color: C.textFaint, fontFamily: "'DM Mono', monospace" }}>
                Nessun modello Qwen3
              </div>
            )}
          </div>

          {/* Thinking toggle */}
          <label style={{
            display: "flex", alignItems: "center", gap: 8,
            marginTop: 10, cursor: "pointer", fontSize: 12, color: C.textMuted,
          }}>
            <div
              onClick={() => qw.setThinkingEnabled(v => !v)}
              style={{
                width: 34, height: 18, borderRadius: 9,
                background: qw.thinkingEnabled ? C.amber : C.border,
                position: "relative", transition: "background .2s",
                cursor: "pointer",
              }}
            >
              <div style={{
                position: "absolute", top: 2, left: qw.thinkingEnabled ? 16 : 2,
                width: 14, height: 14, borderRadius: "50%", background: "#fff",
                transition: "left .2s",
              }} />
            </div>
            <span>Thinking mode</span>
          </label>
        </div>

        {/* New session button */}
        <div style={{ padding: "12px 14px 4px" }}>
          <button
            onClick={() => qw.newSession()}
            style={{
              width: "100%", padding: "8px 14px",
              background: C.bgMsgUser, border: "none",
              borderRadius: 9, color: C.amberLight,
              fontFamily: "'DM Mono', monospace", fontSize: 12,
              fontWeight: 500, cursor: "pointer", textAlign: "left",
              display: "flex", alignItems: "center", gap: 8,
            }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
            Nuova Chat
          </button>
        </div>

        {/* Session list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "4px 10px" }}>
          {qw.sessions.map(sess => (
            <div
              key={sess.id}
              className={`qw-sidebar-item${qw.activeSession?.id === sess.id ? " active" : ""}`}
              onClick={() => qw.loadSession(sess.id)}
              style={{
                padding: "8px 10px", borderRadius: 8, marginBottom: 2,
                cursor: "pointer", border: "1px solid transparent",
                transition: "background .12s",
              }}
            >
              <div style={{ fontSize: 12.5, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {sess.title}
              </div>
              <div style={{ fontSize: 10.5, color: C.textFaint, fontFamily: "'DM Mono', monospace", marginTop: 2, display: "flex", gap: 8 }}>
                <span>{sess.model}</span>
                <span>{fmtDate(sess.updated_at)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Settings */}
        <div style={{ borderTop: `1px solid ${C.border}`, padding: "10px 14px" }}>
          <button
            onClick={() => setShowSettings(v => !v)}
            style={{
              background: "transparent", border: "none", cursor: "pointer",
              fontSize: 12, color: C.textMuted, display: "flex", alignItems: "center", gap: 6,
              fontFamily: "'DM Mono', monospace", padding: 0,
            }}
          >
            ⚙ Impostazioni
          </button>
        </div>
      </aside>

      {/* ─── Main area ─────────────────────────────────────────── */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Topbar */}
        <div style={{
          padding: "14px 28px", borderBottom: `1px solid ${C.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: C.bg, flexShrink: 0,
        }}>
          <div>
            <span style={{ fontSize: 15, color: C.text }}>
              {qw.activeSession?.title ?? "Seleziona o avvia una chat"}
            </span>
            {qw.activeSession && (
              <span style={{
                marginLeft: 10, fontSize: 11, color: C.textFaint,
                fontFamily: "'DM Mono', monospace",
              }}>
                {qw.activeSession.model}
                {qw.activeSession.thinking_mode && (
                  <span className="qw-tag" style={{ marginLeft: 8 }}>thinking</span>
                )}
              </span>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              onClick={() => qw.checkOllama()}
              title="Riconnetti Ollama"
              style={{
                background: "transparent", border: `1px solid ${C.border}`,
                borderRadius: 7, color: C.textMuted, cursor: "pointer",
                fontSize: 12, padding: "4px 12px",
                fontFamily: "'DM Mono', monospace",
              }}
            >
              ↺ Sync
            </button>
            {qw.messages.length > 0 && (
              <button
                onClick={qw.clearMessages}
                style={{
                  background: "transparent", border: `1px solid ${C.border}`,
                  borderRadius: 7, color: C.textMuted, cursor: "pointer",
                  fontSize: 12, padding: "4px 12px",
                  fontFamily: "'DM Mono', monospace",
                }}
              >
                ✕ Clear
              </button>
            )}
          </div>
        </div>

        {/* Offline banner */}
        {qw.isOnline === false && (
          <div style={{
            background: C.redLight, borderBottom: `1px solid #e8c0bc`,
            padding: "8px 28px", fontSize: 12.5, color: C.red,
            display: "flex", gap: 12, alignItems: "center",
          }}>
            <span>⚠ Ollama non raggiungibile.</span>
            <span style={{ color: C.textMuted }}>
              Esegui nel terminale:{" "}
              <code style={{ fontFamily: "'DM Mono', monospace", background: "#f8e8e8", padding: "1px 6px", borderRadius: 4 }}>
                ollama serve
              </code>
              {" "}poi{" "}
              <span
                onClick={() => qw.checkOllama()}
                style={{ color: C.amber, cursor: "pointer", textDecoration: "underline" }}
              >
                riprova
              </span>
            </span>
          </div>
        )}

        {/* Model not installed banner */}
        {qw.isOnline === true && availableQwen3.length === 0 && (
          <div style={{
            background: "#fffaee", borderBottom: `1px solid ${C.amberLight}`,
            padding: "8px 28px", fontSize: 12.5, color: C.amberDeep,
          }}>
            Nessun modello Qwen3 installato. Esegui:{" "}
            <code style={{ fontFamily: "'DM Mono', monospace", background: C.amberLight, padding: "1px 8px", borderRadius: 4 }}>
              ollama pull qwen3:8b
            </code>
          </div>
        )}

        {/* Error banner */}
        {qw.error && (
          <div style={{
            margin: "0 28px", marginTop: 12,
            background: C.redLight, border: `1px solid #e8c0bc`,
            borderRadius: 9, padding: "10px 16px",
            fontSize: 13, color: C.red,
          }}>
            ⚠ {qw.error}
          </div>
        )}

        {/* Messages area */}
        <div style={{ flex: 1, overflowY: "auto", padding: "28px 28px 12px" }}>
          {qw.messages.length === 0 ? (
            /* Empty state */
            <div style={{
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              height: "100%", gap: 20,
            }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 42, marginBottom: 10, opacity: .7 }}>
                  <span style={{ fontFamily: "'Lora', serif", fontStyle: "italic", color: C.amber }}>Q</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 28, color: C.textMuted }}>wen3</span>
                </div>
                <div style={{ fontSize: 15, color: C.textMuted, fontStyle: "italic" }}>
                  AI locale, privata, con ragionamento avanzato
                </div>
                <div style={{ fontSize: 12, color: C.textFaint, marginTop: 4, fontFamily: "'DM Mono', monospace" }}>
                  modello: {qw.selectedModel} · thinking: {qw.thinkingEnabled ? "on" : "off"}
                </div>
              </div>

              {/* Starter chips */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", maxWidth: 600 }}>
                {STARTERS.map(s => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    style={{
                      padding: "7px 16px",
                      background: "#fff", border: `1px solid ${C.border}`,
                      borderRadius: 20, cursor: "pointer",
                      fontSize: 13, color: C.textMuted,
                      fontFamily: "'Lora', serif", fontStyle: "italic",
                      transition: "border-color .15s",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Message list */
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {qw.messages.map((msg, i) => (
                <MessageBubble
                  key={msg.id ?? i}
                  msg={msg}
                  isLast={i === qw.messages.length - 1}
                  isStreaming={qw.isStreaming}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div style={{ padding: "12px 28px 20px", flexShrink: 0 }}>
          <div style={{
            display: "flex", gap: 10, alignItems: "flex-end",
            background: C.bgInput,
            border: `1px solid ${C.border}`,
            borderRadius: 14,
            padding: "10px 14px",
            boxShadow: "0 2px 8px rgba(0,0,0,.06)",
          }}>
            <textarea
              ref={textareaRef}
              className="qw-textarea"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder={
                qw.isOnline === false
                  ? "Ollama offline..."
                  : availableQwen3.length === 0
                  ? "Installa un modello Qwen3 prima..."
                  : "Scrivi un messaggio... (Invio per inviare)"
              }
              disabled={(qw.isLoading && !qw.isStreaming) || qw.isOnline === false}
              rows={1}
              style={{
                flex: 1, background: "transparent", border: "none",
                outline: "none", resize: "none",
                color: C.text, fontSize: 14, lineHeight: 1.6,
                fontFamily: "'Lora', serif",
                minHeight: 38, maxHeight: 180,
              }}
            />
            {qw.isStreaming ? (
              <button
                onClick={qw.stopGeneration}
                style={{
                  padding: "8px 18px", background: C.redLight,
                  border: `1px solid #e8c0bc`, borderRadius: 9,
                  color: C.red, cursor: "pointer",
                  fontFamily: "'DM Mono', monospace", fontSize: 12,
                  flexShrink: 0,
                }}
              >
                ◼ Stop
              </button>
            ) : (
              <button
                className="qw-btn-send"
                onClick={handleSend}
                disabled={!input.trim() || qw.isLoading || qw.isOnline === false || availableQwen3.length === 0}
                style={{
                  padding: "8px 20px",
                  background: (!input.trim() || qw.isOnline === false) ? C.borderLight : C.amber,
                  border: "none", borderRadius: 9,
                  color: (!input.trim() || qw.isOnline === false) ? C.textFaint : "#fff",
                  cursor: (!input.trim() || qw.isOnline === false) ? "not-allowed" : "pointer",
                  fontFamily: "'DM Mono', monospace", fontSize: 13,
                  fontWeight: 500, flexShrink: 0,
                }}
              >
                Invia
              </button>
            )}
          </div>
          <div style={{ fontSize: 11, color: C.textFaint, textAlign: "center", marginTop: 8, fontFamily: "'DM Mono', monospace" }}>
            Shift+Invio per andare a capo · I dati rimangono sul tuo computer
          </div>
        </div>
      </main>

      {/* ─── Settings panel ────────────────────────────────────── */}
      {showSettings && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(28,20,16,.5)", backdropFilter: "blur(4px)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }} onClick={() => setShowSettings(false)}>
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: "#fff", borderRadius: 16, padding: 32, width: 480,
              border: `1px solid ${C.border}`,
              boxShadow: "0 20px 60px rgba(0,0,0,.15)",
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 24 }}>
              Impostazioni Qwen3
            </div>

            {/* Ollama URL */}
            <label style={{ display: "block", marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>
                Ollama URL
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={ollamaUrlDraft}
                  onChange={e => setOllamaUrlDraft(e.target.value)}
                  style={{
                    flex: 1, padding: "8px 12px",
                    border: `1px solid ${C.border}`, borderRadius: 8,
                    fontFamily: "'DM Mono', monospace", fontSize: 13, color: C.text,
                    outline: "none",
                  }}
                />
                <button
                  onClick={() => {
                    qw.saveSettings({ ollama_url: ollamaUrlDraft });
                    qw.checkOllama(ollamaUrlDraft);
                  }}
                  style={{
                    padding: "8px 14px", background: C.amber,
                    border: "none", borderRadius: 8, color: "#fff",
                    cursor: "pointer", fontSize: 12,
                    fontFamily: "'DM Mono', monospace",
                  }}
                >
                  Applica
                </button>
              </div>
            </label>

            {/* Temperature */}
            <label style={{ display: "block", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: C.textMuted, fontFamily: "'DM Mono', monospace" }}>Temperature</span>
                <span style={{ fontSize: 12, color: C.amber, fontFamily: "'DM Mono', monospace" }}>{qw.settings.temperature}</span>
              </div>
              <input
                type="range" min={0} max={1} step={0.05}
                value={qw.settings.temperature}
                onChange={e => qw.saveSettings({ temperature: parseFloat(e.target.value) })}
                style={{ width: "100%", accentColor: C.amber }}
              />
            </label>

            {/* System prompt */}
            <label style={{ display: "block", marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>System Prompt</div>
              <textarea
                rows={3}
                value={qw.settings.system_prompt}
                onChange={e => qw.saveSettings({ system_prompt: e.target.value })}
                style={{
                  width: "100%", padding: "8px 12px",
                  border: `1px solid ${C.border}`, borderRadius: 8,
                  fontSize: 13, color: C.text, fontFamily: "'Lora', serif",
                  resize: "vertical", outline: "none", lineHeight: 1.5,
                }}
              />
            </label>

            {/* Modelli DB */}
            {qw.dbModels.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 8, fontFamily: "'DM Mono', monospace" }}>
                  Modelli Qwen3 disponibili (via Ollama)
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {qw.dbModels.map(m => (
                    <div key={m.name} style={{
                      display: "flex", justifyContent: "space-between",
                      padding: "6px 12px", borderRadius: 7,
                      background: qw.ollamaModels.includes(m.name) ? C.greenLight : C.bgSidebar,
                      fontSize: 12, fontFamily: "'DM Mono', monospace",
                    }}>
                      <span style={{ color: C.text }}>{m.display_name}</span>
                      <span style={{ color: C.textMuted }}>
                        {m.size_gb}GB ·{" "}
                        <span style={{ color: qw.ollamaModels.includes(m.name) ? C.green : C.textFaint }}>
                          {qw.ollamaModels.includes(m.name) ? "✓ installato" : `ollama pull ${m.name}`}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setShowSettings(false)}
              style={{
                width: "100%", padding: "10px",
                background: C.bgMsgUser, border: "none",
                borderRadius: 9, color: C.amberLight,
                cursor: "pointer", fontFamily: "'DM Mono', monospace",
                fontSize: 13,
              }}
            >
              Chiudi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
