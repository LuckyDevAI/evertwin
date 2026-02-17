import { useState } from "react";
import { useTTS, type TTSState } from "@/hooks/useTTS";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Download, Volume2, Pause, Square, Play } from "lucide-react";

const stateLabel: Record<TTSState, string> = {
  idle: "Pronto",
  loading: "Caricamento...",
  speaking: "In riproduzione",
  paused: "In pausa",
};

const TTSAgent = () => {
  const { speak, pause, resume, stop, state, isModelLoaded, loadModel, error } = useTTS();
  const [text, setText] = useState("");

  const handleSpeak = () => {
    if (text.trim()) speak(text.trim());
  };

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-sm">🔊 TTS Agent</h3>
        {!isModelLoaded && (
          <Button onClick={loadModel} disabled={state === "loading"} variant="outline" size="sm" className="gap-2">
            {state === "loading" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            {state === "loading" ? "Caricamento..." : "Carica modello"}
          </Button>
        )}
        {isModelLoaded && (
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
            {stateLabel[state]}
          </span>
        )}
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Scrivi il testo da leggere..."
        rows={3}
        maxLength={500}
      />

      <div className="flex items-center gap-2">
        {/* Play / Resume */}
        {state === "paused" ? (
          <Button onClick={resume} size="sm" className="gap-2">
            <Play className="h-4 w-4" /> Riprendi
          </Button>
        ) : (
          <Button
            onClick={handleSpeak}
            disabled={!text.trim() || state === "speaking" || state === "loading"}
            size="sm"
            className="gap-2"
          >
            {state === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
            Leggi
          </Button>
        )}

        {/* Pause */}
        {state === "speaking" && (
          <Button onClick={pause} size="sm" variant="outline" className="gap-2">
            <Pause className="h-4 w-4" /> Pausa
          </Button>
        )}

        {/* Stop */}
        {(state === "speaking" || state === "paused") && (
          <Button onClick={stop} size="sm" variant="destructive" className="gap-2">
            <Square className="h-4 w-4" /> Stop
          </Button>
        )}

        <span className="text-xs text-muted-foreground ml-auto">{text.length}/500</span>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default TTSAgent;
