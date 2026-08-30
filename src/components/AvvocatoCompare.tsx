import { useCallback, useMemo, useState } from "react";
import { Scale, Loader2, Play, Trophy, Timer, FileText, BookOpen, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type Engine = "gemini" | "ornith";

interface RunResult {
  text: string;
  latencyMs: number;
  ttfbMs: number;
  error?: string;
  done: boolean;
}

const EMPTY: RunResult = { text: "", latencyMs: 0, ttfbMs: 0, done: false };

const ENGINES: { id: Engine; label: string }[] = [
  { id: "gemini", label: "Gemini" },
  { id: "ornith", label: "Ornith 35B" },
];

const TEST_SET = [
  "Quali sono i termini di prescrizione per un risarcimento danni da illecito extracontrattuale?",
  "Come si impugna una multa stradale e quali sono i termini?",
  "Quali sono i diritti dell'inquilino in caso di sfratto per morosità?",
];

// --- Metriche di qualità automatiche ---
const LAW_REF = /(art(?:\.|icolo)\s*\d+|c\.?c\.?\b|c\.?p\.?c\.?\b|d\.?lgs\.?|legge\s+n?\.?\s*\d+|cassazione|sentenza\s+n?\.?\s*\d+|codice\s+(civile|penale|della\s+strada))/gi;
const STRUCT = /(^|\n)\s*(?:[-*•]|\d+[.)])\s+/g;
const DISCLAIMER = /(non costituisce consulenza|consultare un avvocato|solo a scopo informativ)/i;

function scoreOf(r: RunResult) {
  if (r.error || !r.text.trim()) return { total: 0, refs: 0, structure: 0, depth: 0, speed: 0, disclaimer: 0 };
  const words = r.text.trim().split(/\s+/).length;
  const refs = Math.min(30, (r.text.match(LAW_REF)?.length ?? 0) * 6);
  const structure = Math.min(20, (r.text.match(STRUCT)?.length ?? 0) * 4);
  const depth = Math.min(25, Math.round((words / 320) * 25));
  const speed = Math.max(0, Math.round(15 - (r.latencyMs / 1000 - 2) * 1.5));
  const disclaimer = DISCLAIMER.test(r.text) ? 10 : 0;
  return {
    refs,
    structure,
    depth,
    speed: Math.min(15, speed),
    disclaimer,
    total: refs + structure + depth + Math.min(15, speed) + disclaimer,
  };
}

const AvvocatoCompare = () => {
  const [question, setQuestion] = useState("");
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<Record<Engine, RunResult>>({ gemini: EMPTY, ornith: EMPTY });

  const runEngine = useCallback(async (engine: Engine, prompt: string) => {
    const started = performance.now();
    let ttfb = 0;
    let acc = "";
    const push = (chunk: string) => {
      if (!ttfb) ttfb = performance.now() - started;
      acc += chunk;
      setResults(prev => ({
        ...prev,
        [engine]: { ...prev[engine], text: acc, ttfbMs: ttfb, latencyMs: performance.now() - started },
      }));
    };

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        setResults(prev => ({
          ...prev,
          [engine]: { ...EMPTY, done: true, error: "Accedi per usare Avvocato AI." },
        }));
        return;
      }
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/avvocato-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ messages: [{ role: "user", content: prompt }], engine }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: `Errore ${resp.status}` }));
        setResults(prev => ({
          ...prev,
          [engine]: { ...EMPTY, done: true, error: err.error || `Errore ${resp.status}`, latencyMs: performance.now() - started },
        }));
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const content = JSON.parse(jsonStr)?.choices?.[0]?.delta?.content;
            if (content) push(content);
          } catch { /* partial chunk */ }
        }
      }
      setResults(prev => ({
        ...prev,
        [engine]: { ...prev[engine], done: true, latencyMs: performance.now() - started },
      }));
    } catch (e) {
      setResults(prev => ({
        ...prev,
        [engine]: { ...EMPTY, done: true, error: "Errore di connessione", latencyMs: performance.now() - started },
      }));
      console.error("compare error", engine, e);
    }
  }, []);

  const runTest = useCallback(async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || running) return;

    const { ensureAIConsent } = await import("@/lib/aiConsent");
    if (!(await ensureAIConsent())) {
      toast({ title: "Consenso AI necessario", description: "Attiva il consenso all'uso dell'AI per eseguire il test." });
      return;
    }

    setQuestion(trimmed);
    setResults({ gemini: EMPTY, ornith: EMPTY });
    setRunning(true);
    await Promise.all(ENGINES.map(e => runEngine(e.id, trimmed)));
    setRunning(false);
  }, [running, runEngine]);

  const scores = useMemo(() => ({
    gemini: scoreOf(results.gemini),
    ornith: scoreOf(results.ornith),
  }), [results]);

  const bothDone = results.gemini.done && results.ornith.done;
  const winner: Engine | "tie" | null = !bothDone
    ? null
    : scores.gemini.total === scores.ornith.total
      ? "tie"
      : scores.gemini.total > scores.ornith.total ? "gemini" : "ornith";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center flex-shrink-0">
          <Trophy className="h-5 w-5 text-white" />
        </div>
        <div>
          <h3 className="text-base font-bold">Test di qualità automatico</h3>
          <p className="text-xs text-muted-foreground">
            Stessa domanda inviata a Gemini e Ornith 35B: risposte affiancate e punteggio automatico.
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Domanda giuridica da usare per il confronto…"
          className="min-h-[72px] resize-none"
        />
        <Button
          onClick={() => runTest(question)}
          disabled={!question.trim() || running}
          className="h-[72px] w-[52px] flex-shrink-0"
          size="icon"
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TEST_SET.map((t, i) => (
          <button
            key={i}
            type="button"
            disabled={running}
            onClick={() => runTest(t)}
            className="text-[11px] px-2 py-1 rounded-full bg-secondary/50 hover:bg-secondary transition-colors disabled:opacity-50 text-left"
          >
            Test {i + 1}: {t.length > 34 ? t.slice(0, 34) + "…" : t}
          </button>
        ))}
      </div>

      {winner && (
        <div className="rounded-xl border border-border bg-secondary/30 px-3 py-2 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <p className="text-xs font-medium">
            {winner === "tie"
              ? "Pareggio tecnico tra i due motori."
              : `Vince ${ENGINES.find(e => e.id === winner)!.label} — ${scores[winner].total}/100 punti`}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {ENGINES.map(({ id, label }) => {
          const r = results[id];
          const s = scores[id];
          const isWinner = winner && winner !== "tie" && winner === id;
          return (
            <div
              key={id}
              className={`rounded-xl border p-3 space-y-2 bg-secondary/20 ${
                isWinner ? "border-emerald-500/50" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-amber-400" />
                  <span className="text-sm font-semibold">{label}</span>
                </div>
                {r.done && !r.error && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                    {s.total}/100
                  </span>
                )}
              </div>

              {r.done && !r.error && (
                <div className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/60">
                    <Timer className="h-3 w-3" /> {(r.latencyMs / 1000).toFixed(1)}s
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/60">
                    <BookOpen className="h-3 w-3" /> Rif. norme {s.refs}/30
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/60">
                    <FileText className="h-3 w-3" /> Struttura {s.structure}/20
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/60">
                    Profondità {s.depth}/25
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary/60">
                    <ShieldAlert className="h-3 w-3" /> Disclaimer {s.disclaimer}/10
                  </span>
                </div>
              )}

              <div className="h-[280px] overflow-y-auto rounded-lg bg-background/40 p-2.5 border border-border/50">
                {r.error ? (
                  <p className="text-xs text-destructive">{r.error}</p>
                ) : r.text ? (
                  <p className="text-xs whitespace-pre-wrap leading-relaxed">{r.text}</p>
                ) : running ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> In attesa della risposta…
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Nessuna risposta ancora.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AvvocatoCompare;
