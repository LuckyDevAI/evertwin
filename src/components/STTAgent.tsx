// src/components/STTAgent.tsx
// Speech-to-Text Agent — adapted to project design system

import { useState, useRef, useEffect, useCallback } from "react";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import {
  saveTranscript, listTranscripts, deleteTranscript,
  generateTranscriptId, calculateDuration, countWords,
  exportAsJSON, exportAsTXT, exportAsSRT,
  type SavedTranscript,
} from "@/utils/transcriptStore";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Mic, Square, Pause, Play, Save, Trash2, Download, Copy,
  Check, ChevronDown, Loader2, Sparkles, AlertTriangle,
} from "lucide-react";

// ─── Audio Visualizer ─────────────────────────────────────────────────────────
function AudioBars({ active }: { active: boolean }) {
  const bars = 20;
  return (
    <div className="flex items-center gap-[2px] h-10 justify-center">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-[3px] rounded-sm transition-all duration-200 ${
            active ? "bg-primary" : "bg-muted"
          }`}
          style={{
            height: active ? `${Math.random() * 32 + 6}px` : "4px",
            animation: active ? `stt-bar-bounce ${0.3 + Math.random() * 0.5}s ease-in-out infinite alternate` : "none",
            animationDelay: `${i * 25}ms`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Confidence meter ─────────────────────────────────────────────────────────
function ConfidenceMeter({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Conf</span>
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full transition-all duration-300 rounded-full bg-primary"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-mono font-bold text-primary">{pct}%</span>
    </div>
  );
}

// ─── Language selector ────────────────────────────────────────────────────────
function LanguageSelector({
  languages, current, onChange,
}: {
  languages: Array<{ code: string; name: string; flag: string }>;
  current: string;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = languages.find(l => l.code === current);

  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen(!open)} className="gap-2">
        <span className="text-lg">{selected?.flag}</span>
        <span className="hidden sm:inline text-xs">{selected?.name}</span>
        <ChevronDown className="h-3 w-3" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full mt-2 right-0 w-64 max-h-80 overflow-y-auto
            bg-card border border-border rounded-lg shadow-2xl z-50">
            {languages.map(lang => (
              <button
                key={lang.code}
                onClick={() => { onChange(lang.code); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-xs
                  transition-all ${
                  lang.code === current
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span className="text-lg">{lang.flag}</span>
                <span className="flex-1">{lang.name}</span>
                {lang.code === current && <Check className="h-3 w-3" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Transcript card ──────────────────────────────────────────────────────────
function TranscriptCard({
  transcript, onDelete, onExport,
}: {
  transcript: SavedTranscript;
  onDelete: () => void;
  onExport: (format: "json" | "txt" | "srt") => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const preview = transcript.text.slice(0, 120) + (transcript.text.length > 120 ? "…" : "");

  return (
    <div className="border border-border rounded-lg bg-card p-4 hover:border-primary/30 transition-all group">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex-1">
          <h3 className="text-sm font-bold text-primary mb-1">{transcript.title}</h3>
          <p className="text-[10px] text-muted-foreground">
            {new Date(transcript.createdAt).toLocaleString("it-IT")} · {transcript.wordCount} parole · {transcript.duration}s
          </p>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onExport("txt")} title="Export TXT">
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={onDelete} title="Elimina">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <p className={`text-xs text-muted-foreground leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
        {expanded ? transcript.text : preview}
      </p>

      {transcript.text.length > 120 && (
        <button onClick={() => setExpanded(!expanded)}
          className="mt-2 text-[10px] text-primary hover:underline">
          {expanded ? "Riduci" : "Espandi"}
        </button>
      )}

      {transcript.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {transcript.tags.map(tag => (
            <span key={tag} className="text-[9px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function STTAgent() {
  const {
    state, start, stop, pause, resume, changeLanguage, clearTranscript, languages,
  } = useSpeechRecognition();

  const [tab, setTab] = useState<"live" | "transcripts">("live");
  const [savedTranscripts, setSavedTranscripts] = useState<SavedTranscript[]>([]);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [transcriptTitle, setTranscriptTitle] = useState("");
  const [isPostProcessing, setIsPostProcessing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listTranscripts().then(setSavedTranscripts);
  }, []);

  useEffect(() => {
    if (textareaRef.current && state.status === "listening") {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [state.transcript, state.interimTranscript, state.status]);

  const handleSave = useCallback(async () => {
    if (!state.transcript.trim()) return;
    const title = transcriptTitle.trim() || `Trascrizione ${new Date().toLocaleTimeString("it-IT")}`;
    const transcript: SavedTranscript = {
      id: generateTranscriptId(),
      title,
      text: state.transcript,
      segments: state.segments,
      language: state.currentLanguage,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wordCount: countWords(state.transcript),
      duration: calculateDuration(state.segments),
      tags: [],
    };
    await saveTranscript(transcript);
    setSavedTranscripts(await listTranscripts());
    setSaveDialogOpen(false);
    setTranscriptTitle("");
    toast.success("Trascrizione salvata!");
  }, [state.transcript, state.segments, state.currentLanguage, transcriptTitle]);

  const handleDelete = useCallback(async (id: string) => {
    await deleteTranscript(id);
    setSavedTranscripts(await listTranscripts());
    toast.success("Trascrizione eliminata");
  }, []);

  const handleExport = useCallback((transcript: SavedTranscript, format: "json" | "txt" | "srt") => {
    let content: string, filename: string, mimeType: string;
    switch (format) {
      case "json":
        content = exportAsJSON(transcript); filename = `${transcript.title}.json`; mimeType = "application/json"; break;
      case "srt":
        content = exportAsSRT(transcript); filename = `${transcript.title}.srt`; mimeType = "text/plain"; break;
      default:
        content = exportAsTXT(transcript); filename = `${transcript.title}.txt`; mimeType = "text/plain";
    }
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handlePostProcess = useCallback(async () => {
    if (!state.transcript.trim()) return;
    setIsPostProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("stt-postprocess", {
        body: {
          text: state.transcript,
          language: state.currentLanguage,
          operations: ["punctuation", "capitalization", "paragraphs"],
        },
      });
      if (error) throw error;
      if (data?.processed) {
        toast.success("Testo formattato!");
      }
    } catch (err: any) {
      console.error("Post-processing failed:", err);
      toast.error("Errore nella formattazione");
    } finally {
      setIsPostProcessing(false);
    }
  }, [state.transcript, state.currentLanguage]);

  const copyToClipboard = () => {
    navigator.clipboard?.writeText(state.transcript);
    toast.success("Testo copiato!");
  };

  const isListening = state.status === "listening";
  const isPaused = state.status === "paused";
  const hasContent = state.transcript.length > 0;
  const fullTranscript = state.transcript + (state.interimTranscript ? ` ${state.interimTranscript}` : "");

  return (
    <>
      <style>{`@keyframes stt-bar-bounce { from{transform:scaleY(0.3)} to{transform:scaleY(1.2)} }`}</style>

      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center border-2 transition-all ${
              isListening
                ? "border-primary text-primary bg-primary/10 shadow-lg shadow-primary/20"
                : "border-border text-muted-foreground"
            }`}>
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                STT<span className="text-primary">Agent</span>
              </h2>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                {state.isSupported ? "Web Speech API · Zero costi" : "Non supportato"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Status pill */}
            <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
              isListening ? "border-primary/40 bg-primary/10 text-primary"
              : state.status === "error" ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border bg-secondary text-muted-foreground"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isListening ? "bg-primary animate-pulse" : "bg-muted-foreground"}`} />
              {state.status}
            </div>
            <LanguageSelector languages={languages} current={state.currentLanguage} onChange={changeLanguage} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 border-b border-border">
          {(["live", "transcripts"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
                tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {t === "live" ? "🔴 Live" : "📁 Archivio"}
            </button>
          ))}
        </div>

        {/* TAB: LIVE */}
        {tab === "live" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left: Controls */}
            <div className="lg:col-span-1 space-y-4">
              <div className="p-4 rounded-xl border border-border bg-card space-y-4">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Controlli</p>

                <AudioBars active={isListening} />

                <div className="flex gap-2">
                  {!isListening && !isPaused && (
                    <Button variant="glow" className="flex-1" onClick={start} disabled={!state.isSupported}>
                      <Mic className="h-4 w-4" /> Avvia
                    </Button>
                  )}
                  {isListening && (
                    <>
                      <Button variant="outline" className="flex-1" onClick={pause}>
                        <Pause className="h-4 w-4" /> Pausa
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={stop}>
                        <Square className="h-4 w-4" /> Stop
                      </Button>
                    </>
                  )}
                  {isPaused && (
                    <Button variant="glow" className="flex-1" onClick={resume}>
                      <Play className="h-4 w-4" /> Riprendi
                    </Button>
                  )}
                </div>

                {isListening && state.confidence > 0 && <ConfidenceMeter value={state.confidence} />}

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border">
                  <div className="text-center">
                    <p className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Parole</p>
                    <p className="text-lg font-bold text-primary">{countWords(state.transcript)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Segmenti</p>
                    <p className="text-lg font-bold text-accent-foreground">{state.segments.length}</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-2">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Azioni</p>
                <Button variant="outline" className="w-full justify-start" disabled={!hasContent}
                  onClick={() => setSaveDialogOpen(true)}>
                  <Save className="h-4 w-4" /> Salva trascrizione
                </Button>
                <Button variant="outline" className="w-full justify-start" disabled={!hasContent}
                  onClick={copyToClipboard}>
                  <Copy className="h-4 w-4" /> Copia testo
                </Button>
                <Button variant="outline" className="w-full justify-start hover:text-destructive hover:border-destructive/50"
                  disabled={!hasContent} onClick={clearTranscript}>
                  <Trash2 className="h-4 w-4" /> Cancella tutto
                </Button>
                <Button variant="outline" className="w-full justify-start" disabled={!hasContent || isPostProcessing}
                  onClick={handlePostProcess}>
                  {isPostProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {isPostProcessing ? "Elaborazione…" : "Formatta testo"}
                </Button>
              </div>
            </div>

            {/* Right: Transcript */}
            <div className="lg:col-span-2">
              <div className="p-4 rounded-xl border border-border bg-card h-full flex flex-col">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-3">
                  Trascrizione in tempo reale
                </p>
                <textarea
                  ref={textareaRef}
                  value={fullTranscript}
                  readOnly
                  placeholder="Il testo trascritto apparirà qui..."
                  className="flex-1 min-h-[300px] w-full bg-secondary/50 border border-border rounded-lg p-4
                    text-sm text-foreground placeholder:text-muted-foreground resize-none
                    focus:outline-none focus:ring-2 focus:ring-ring leading-relaxed"
                />
                {state.interimTranscript && (
                  <p className="mt-2 text-xs text-muted-foreground italic">
                    ✨ {state.interimTranscript}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: TRANSCRIPTS */}
        {tab === "transcripts" && (
          <div className="space-y-4">
            {savedTranscripts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <Mic className="h-12 w-12 text-muted" />
                <p className="text-sm text-muted-foreground">Nessuna trascrizione salvata</p>
                <Button variant="glow" onClick={() => setTab("live")}>
                  + Crea trascrizione
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedTranscripts.map(tr => (
                  <TranscriptCard key={tr.id} transcript={tr}
                    onDelete={() => handleDelete(tr.id)}
                    onExport={(fmt) => handleExport(tr, fmt)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {state.error && (
          <div className="px-4 py-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {state.error}
          </div>
        )}

        {!state.isSupported && (
          <div className="px-4 py-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 text-xs">
            ⚠️ Web Speech API non supportata in questo browser. Prova Chrome, Edge, o Safari.
          </div>
        )}

        {/* Save Dialog */}
        {saveDialogOpen && (
          <>
            <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50" onClick={() => setSaveDialogOpen(false)} />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
              <div className="w-full max-w-md bg-card border-2 border-primary rounded-xl p-6 shadow-2xl">
                <h3 className="text-lg font-bold text-primary mb-4">Salva trascrizione</h3>
                <Input
                  value={transcriptTitle}
                  onChange={e => setTranscriptTitle(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSave()}
                  placeholder="Titolo (es: Riunione 15/02)"
                  autoFocus
                />
                <div className="flex gap-3 mt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setSaveDialogOpen(false)}>
                    Annulla
                  </Button>
                  <Button variant="glow" className="flex-1" onClick={handleSave}>
                    Salva
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
