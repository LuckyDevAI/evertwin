import { useState, useRef, useEffect, useCallback } from "react";
import { useVoiceClone } from "@/hooks/useVoiceClone";
import { semitonesToLabel } from "@/utils/voiceTransformer";
import type { VoiceProfile } from "@/utils/voiceAnalyzer";
import { Mic, Square, Play, Trash2, Check, Dna, Download, User, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";

// ─── Waveform Canvas ──────────────────────────────────────────────────────────
function WaveformCanvas({ data, color = "#22d3ee", height = 80 }: {
  data: Float32Array | null; color?: string; height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (!data) {
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      return;
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 8;
    ctx.shadowColor = color;
    ctx.beginPath();
    const sliceW = W / data.length;
    for (let i = 0; i < data.length; i++) {
      const x = i * sliceW;
      const y = ((data[i] + 1) / 2) * H;
      if (i === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
    }
    ctx.stroke();
  }, [data, color]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={height}
      className="w-full rounded-lg bg-zinc-950"
      style={{ height: `${height}px` }}
    />
  );
}

// ─── Spectrum Canvas ──────────────────────────────────────────────────────────
function SpectrumCanvas({ data }: { data: Uint8Array | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (!data) return;
    const barW = (W / data.length) * 2;
    for (let i = 0; i < data.length / 2; i++) {
      const barH = (data[i] / 255) * H;
      const hue = 180 + (i / data.length) * 60;
      ctx.fillStyle = `hsl(${hue}, 80%, 55%)`;
      ctx.fillRect(i * barW, H - barH, barW - 1, barH);
    }
  }, [data]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={60}
      className="w-full rounded-lg bg-zinc-950"
      style={{ height: "60px" }}
    />
  );
}

// ─── Profile Card ─────────────────────────────────────────────────────────────
function ProfileCard({
  profile, active, onSelect, onDelete,
}: {
  profile: VoiceProfile; active: boolean;
  onSelect: () => void; onDelete: () => void;
}) {
  const pitchLabel = profile.pitchMean > 0
    ? (profile.pitchMean < 165 ? "Basso" : profile.pitchMean < 220 ? "Medio" : "Acuto")
    : "—";

  const pitchColor = profile.pitchMean < 165
    ? "text-sky-400" : profile.pitchMean < 220 ? "text-emerald-400" : "text-rose-400";

  return (
    <div
      onClick={onSelect}
      className={`group relative p-5 rounded-2xl border cursor-pointer transition-all duration-300
        ${active
          ? "border-cyan-500/60 bg-cyan-950/20 shadow-[0_0_30px_rgba(6,182,212,0.15)]"
          : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/60"
        }`}
    >
      {active && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/5 to-transparent pointer-events-none" />
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center border
            ${active ? "bg-cyan-950 border-cyan-700/60 text-cyan-400" : "bg-zinc-800 border-zinc-700 text-zinc-500"}`}>
            <User className="h-4 w-4" />
          </div>
          <div>
            <p className={`font-bold text-sm ${active ? "text-cyan-300" : "text-zinc-300"}`}>
              {profile.name}
            </p>
            <p className="text-[10px] text-zinc-600 font-mono">
              {new Date(profile.createdAt).toLocaleDateString("it-IT")} · {profile.sampleDurationSec}s
            </p>
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-zinc-600
            hover:text-red-400 hover:bg-red-950/40 transition-all"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mb-3">
        {[
          { label: "PITCH", value: `${profile.pitchMean > 0 ? Math.round(profile.pitchMean) : "—"} Hz`, color: pitchColor },
          { label: "TIPO", value: pitchLabel, color: pitchColor },
          { label: "SHIFT", value: semitonesToLabel(profile.transform.pitchShiftSemitones), color: "text-amber-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="text-center">
            <p className="text-[8px] font-mono text-zinc-600 tracking-widest">{label}</p>
            <p className={`text-xs font-mono font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Transform params */}
      <div className="flex flex-wrap gap-1.5">
        {[
          `Rate ×${profile.transform.rate}`,
          `F-shift ×${profile.transform.formantShift}`,
          `Bass +${profile.transform.bassBoost}dB`,
        ].map(tag => (
          <span key={tag} className="px-2 py-0.5 rounded-md bg-zinc-800/80 text-[9px] font-mono text-zinc-500">
            {tag}
          </span>
        ))}
      </div>

      {active && (
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-cyan-500/20 text-[9px] font-mono text-cyan-400 tracking-widest">
          <Check className="h-3 w-3" /> ATTIVO
        </div>
      )}
    </div>
  );
}

// ─── Stat Row ──────────────────────────────────────────────────────────────────
function StatRow({ label, value, unit = "" }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/60 last:border-0">
      <span className="text-[10px] font-mono text-zinc-600 uppercase tracking-wider">{label}</span>
      <span className="text-xs font-mono text-zinc-300 font-bold">
        {value}{unit}
      </span>
    </div>
  );
}

// ─── Progress Ring ────────────────────────────────────────────────────────────
function ProgressRing({ pct, size = 64, stroke = 5, color = "#22d3ee" }: {
  pct: number; size?: number; stroke?: number; color?: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        className="transition-all duration-300" />
    </svg>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function VoiceCloneAgent() {
  const {
    state, activeProfile,
    startRecording, stopRecording,
    createProfile, selectProfile, removeProfile,
    speakWithClone,
    isRecordingReady, canRecord, minDurationMet,
    MIN_RECORDING_SEC,
  } = useVoiceClone();

  const [tab, setTab] = useState<"record" | "profiles" | "synth" | "analyze">("record");
  const [profileName, setProfileName] = useState("");
  const [synthText, setSynthText] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isRecordingReady && nameInputRef.current) {
      nameInputRef.current.focus();
      setTab("record");
    }
  }, [isRecordingReady]);

  useEffect(() => {
    if (state.profiles.length > 0 && !state.activeProfileId) {
      selectProfile(state.profiles[0].id);
    }
  }, [state.profiles, state.activeProfileId, selectProfile]);

  const handleCreateProfile = useCallback(() => {
    createProfile(profileName || `Voce ${new Date().toLocaleTimeString("it-IT")}`);
    setProfileName("");
  }, [profileName, createProfile]);

  const handleSynth = useCallback(() => {
    speakWithClone(synthText);
  }, [synthText, speakWithClone]);

  const isRecording = state.recordingStatus === "recording";
  const isProcessing = state.recordingStatus === "processing";
  const isSpeaking = state.playbackStatus === "playing" || state.playbackStatus === "generating" || state.playbackStatus === "transforming";

  const statusColor = {
    idle: "text-zinc-500",
    recording: "text-red-400",
    processing: "text-amber-400",
    ready: "text-emerald-400",
    error: "text-red-500",
  }[state.recordingStatus] ?? "text-zinc-500";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;700&family=Syne:wght@400;700;800&display=swap');
        @keyframes rec-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
        @keyframes scan { from{background-position:0 0} to{background-position:0 100%} }
        @keyframes shimmer { 0%{background-position:-200%} 100%{background-position:200%} }
      `}</style>

      <div className="relative w-full min-h-[600px] rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950"
        style={{ fontFamily: "'JetBrains Mono', monospace" }}>

        {/* Scanline overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-10"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)",
            animation: "scan 8s linear infinite",
          }}
        />

        {/* Header */}
        <header className="relative z-20 flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-600 to-cyan-900 flex items-center justify-center text-cyan-200 shadow-lg shadow-cyan-900/30">
              <Dna className="h-5 w-5" />
              {isRecording && (
                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border-2 border-zinc-950"
                  style={{ animation: "rec-pulse 1s ease-in-out infinite" }} />
              )}
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-[0.2em] text-zinc-200 uppercase"
                style={{ fontFamily: "'Syne', sans-serif" }}>
                VOICECLONE
              </h1>
              <p className="text-[9px] text-zinc-600 tracking-[0.15em] uppercase">
                No API · Web Audio API · Browser Native
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase ${statusColor}`}>
              <div className={`w-2 h-2 rounded-full ${
                isRecording ? "bg-red-500" : state.recordingStatus === "ready" ? "bg-emerald-500" : "bg-zinc-700"
              }`} />
              {state.recordingStatus.toUpperCase()}
            </div>
            <div className="text-[10px] font-mono text-zinc-600">
              {state.profileCount} profil{state.profileCount === 1 ? "o" : "i"}
            </div>
          </div>
        </header>

        {/* Tabs */}
        <nav className="relative z-20 border-b border-zinc-800 bg-zinc-950/60">
          <div className="flex overflow-x-auto">
            {(["record", "profiles", "synth", "analyze"] as const).map(t => {
              const labels = { record: "01 · REGISTRA", profiles: "02 · PROFILI", synth: "03 · SINTETIZZA", analyze: "04 · ANALISI" };
              return (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-5 py-3 text-[10px] font-mono tracking-[0.15em] uppercase border-b-2 transition-all whitespace-nowrap
                    ${tab === t ? "border-cyan-500 text-cyan-400" : "border-transparent text-zinc-600 hover:text-zinc-400"}`}>
                  {labels[t]}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Content */}
        <main className="relative z-20 p-6">

          {/* ══ TAB: RECORD ════════════════════════════════════════════════ */}
          {tab === "record" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: controls */}
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-5">
                    <h2 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Campione vocale</h2>

                    {/* Timer + ring */}
                    <div className="flex items-center gap-6">
                      <div className="relative">
                        <ProgressRing pct={Math.min(100, (state.recordingSeconds / 120) * 100)} size={80} stroke={4} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-bold text-zinc-200 font-mono">
                            {String(Math.floor(state.recordingSeconds / 60)).padStart(2, "0")}:{String(state.recordingSeconds % 60).padStart(2, "0")}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-zinc-400">
                          {isRecording ? "Registrazione in corso…" : isRecordingReady ? "Pronto per analisi" : "Premi per iniziare"}
                        </p>
                        <p className="text-[10px] text-zinc-600 font-mono">
                          Min {MIN_RECORDING_SEC}s · Max 120s
                        </p>
                        {isRecording && !minDurationMet && (
                          <p className="text-[10px] text-amber-500 font-mono">
                            Registra ancora {MIN_RECORDING_SEC - state.recordingSeconds}s…
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3">
                      {!isRecording ? (
                        <button onClick={startRecording} disabled={!canRecord}
                          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-600 border border-cyan-500 text-white text-xs font-mono
                            hover:bg-cyan-500 transition-all disabled:opacity-40 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                          <Mic className="h-4 w-4" /> REC
                        </button>
                      ) : (
                        <button onClick={stopRecording} disabled={!minDurationMet}
                          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 border border-red-500 text-white text-xs font-mono
                            hover:bg-red-500 transition-all disabled:opacity-40 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
                          <Square className="h-4 w-4" /> STOP
                        </button>
                      )}
                    </div>

                    {/* Tip */}
                    <div className="p-3 rounded-xl bg-zinc-800/30 border border-zinc-800">
                      <p className="text-[10px] text-zinc-500 leading-relaxed flex items-start gap-2">
                        <Info className="h-3 w-3 mt-0.5 shrink-0 text-zinc-600" />
                        Leggi un testo ad alta voce con tono naturale. Più campioni = migliore qualità. Evita rumore di fondo.
                      </p>
                    </div>
                  </div>

                  {/* Analysis progress */}
                  {isProcessing && (
                    <div className="p-5 rounded-2xl border border-amber-900/40 bg-amber-950/10 space-y-3">
                      <h3 className="text-[9px] font-mono text-amber-400 uppercase tracking-widest">ANALISI IN CORSO…</h3>
                      <Progress value={undefined} className="h-1.5" />
                      <p className="text-[10px] text-zinc-600 font-mono">
                        Estrazione pitch · formanti · spettro · prosodia
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: waveform + create */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border border-zinc-800 bg-zinc-900/40">
                    <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest mb-2">
                      Forma d'onda — tempo
                    </p>
                    <WaveformCanvas data={state.waveformData} height={100} />
                  </div>

                  <div className="p-4 rounded-2xl border border-zinc-800 bg-zinc-900/40">
                    <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest mb-2">
                      Spettro — frequenza
                    </p>
                    <SpectrumCanvas data={state.spectrumData} />
                  </div>

                  {isRecordingReady && (
                    <div className="p-5 rounded-2xl border border-emerald-900/40 bg-emerald-950/10 space-y-3">
                      <h3 className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">✓ REGISTRAZIONE COMPLETATA</h3>
                      <div className="flex gap-2">
                        <input
                          ref={nameInputRef}
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && handleCreateProfile()}
                          placeholder="Nome del profilo (es: Mario)"
                          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5
                            text-sm text-zinc-200 placeholder:text-zinc-700 focus:outline-none
                            focus:border-emerald-500/60 font-mono"
                        />
                        <button onClick={handleCreateProfile}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 border border-emerald-500 text-white text-xs font-mono
                            hover:bg-emerald-500 transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                          CREA
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══ TAB: PROFILES ═════════════════════════════════════════════ */}
          {tab === "profiles" && (
            <div className="space-y-4">
              {state.profiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4 text-zinc-700">
                  <Dna className="h-12 w-12 opacity-30" />
                  <p className="text-sm font-mono">Nessun profilo vocale creato.</p>
                  <button onClick={() => setTab("record")}
                    className="px-5 py-2.5 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-cyan-400 text-xs font-mono hover:bg-cyan-950/70 transition-all">
                    + REGISTRA ORA
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.profiles.map(p => (
                    <ProfileCard key={p.id} profile={p} active={p.id === state.activeProfileId}
                      onSelect={() => selectProfile(p.id)}
                      onDelete={() => removeProfile(p.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══ TAB: SYNTH ════════════════════════════════════════════════ */}
          {tab === "synth" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Testo da sintetizzare</h2>
                    {activeProfile && (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-cyan-500/10 text-[9px] font-mono text-cyan-400">
                        <Check className="h-3 w-3" /> {activeProfile.name}
                      </span>
                    )}
                  </div>

                  <textarea
                    value={synthText}
                    onChange={(e) => setSynthText(e.target.value)}
                    placeholder="Scrivi il testo che verrà letto con la voce clonata…"
                    rows={6}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3
                      text-sm text-zinc-200 placeholder:text-zinc-700 resize-none
                      focus:outline-none focus:border-cyan-500/40 leading-relaxed font-mono"
                  />

                  {isSpeaking && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-cyan-950/20 border border-cyan-900/40">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map(i => (
                          <div key={i} className="w-1 bg-cyan-400 rounded-full"
                            style={{
                              height: "20px",
                              animation: `rec-pulse ${0.4 + i * 0.1}s ease-in-out infinite alternate`,
                              animationDelay: `${i * 80}ms`,
                            }} />
                        ))}
                      </div>
                      <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                        {state.playbackStatus === "generating" && "Generazione TTS…"}
                        {state.playbackStatus === "transforming" && "Applicazione profilo…"}
                        {state.playbackStatus === "playing" && "Riproduzione in corso…"}
                      </span>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={handleSynth}
                      disabled={isSpeaking || !synthText.trim() || !activeProfile}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl
                        bg-cyan-600 border border-cyan-500 text-white font-mono text-sm
                        hover:bg-cyan-500 transition-all disabled:opacity-40
                        shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                      <Play className="h-4 w-4" /> SINTETIZZA CON CLONE
                    </button>
                    {state.lastOutputUrl && (
                      <a href={state.lastOutputUrl} download="voice-clone-output.wav"
                        className="px-4 py-3 rounded-xl border border-zinc-700 bg-zinc-900
                          text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-all flex items-center gap-2 text-sm font-mono">
                        <Download className="h-4 w-4" /> WAV
                      </a>
                    )}
                  </div>

                  {!activeProfile && (
                    <p className="text-xs font-mono text-amber-500">
                      ⚠ Seleziona un profilo vocale nel tab PROFILI.
                    </p>
                  )}
                </div>
              </div>

              {/* Profile mini-card */}
              <div className="space-y-4">
                {activeProfile ? (
                  <div className="p-5 rounded-2xl border border-cyan-900/40 bg-cyan-950/10 space-y-4">
                    <h3 className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Profilo attivo</h3>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-cyan-950 border border-cyan-800/40 flex items-center justify-center text-cyan-400">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-bold text-cyan-300">{activeProfile.name}</p>
                        <p className="text-[10px] text-zinc-600 font-mono">{activeProfile.sampleDurationSec}s di campione</p>
                      </div>
                    </div>
                    <div className="space-y-0">
                      <StatRow label="Pitch medio" value={activeProfile.pitchMean > 0 ? Math.round(activeProfile.pitchMean) : "—"} unit="Hz" />
                      <StatRow label="Pitch shift" value={semitonesToLabel(activeProfile.transform.pitchShiftSemitones)} />
                      <StatRow label="Velocità" value={`×${activeProfile.transform.rate}`} />
                      <StatRow label="Form. shift" value={`×${activeProfile.transform.formantShift}`} />
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/30 text-center">
                    <p className="text-sm text-zinc-600 font-mono">Nessun profilo selezionato</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ TAB: ANALYZE ══════════════════════════════════════════════ */}
          {tab === "analyze" && activeProfile && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Pitch (F0)</h3>
                <StatRow label="Media" value={activeProfile.pitchMean} unit="Hz" />
                <StatRow label="Mediana" value={activeProfile.pitchMedian} unit="Hz" />
                <StatRow label="Dev. std" value={activeProfile.pitchStd} unit="Hz" />
                <StatRow label="Min" value={activeProfile.pitchMin} unit="Hz" />
                <StatRow label="Max" value={activeProfile.pitchMax} unit="Hz" />
                <StatRow label="Range" value={activeProfile.pitchRange} unit="Hz" />
                <StatRow label="Voiced %" value={Math.round(activeProfile.voicedRatio * 100)} unit="%" />
              </div>

              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Formanti vocali</h3>
                <StatRow label="F1 (apertura)" value={activeProfile.formants.F1} unit="Hz" />
                <StatRow label="F2 (lingua)" value={activeProfile.formants.F2} unit="Hz" />
                <StatRow label="F3 (timbro)" value={activeProfile.formants.F3} unit="Hz" />
                <StatRow label="Centroide" value={activeProfile.spectralCentroid} unit="Hz" />
                <StatRow label="Rolloff 85%" value={activeProfile.spectralRolloff} unit="Hz" />
                <StatRow label="ZCR" value={activeProfile.zeroCrossingRate} />
              </div>

              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Dinamica & Trasformazione</h3>
                <StatRow label="RMS energia" value={activeProfile.rmsEnergy} />
                <StatRow label="Dyn. range" value={activeProfile.dynamicRange} unit="dB" />
                <StatRow label="Velocità sillabe" value={activeProfile.speakingRateSyllPerSec} unit="sill/s" />
                <StatRow label="Pitch shift" value={semitonesToLabel(activeProfile.transform.pitchShiftSemitones)} />
                <StatRow label="Formant shift" value={`×${activeProfile.transform.formantShift}`} />
                <StatRow label="Bass boost" value={activeProfile.transform.bassBoost} unit="dB" />
                <StatRow label="Presence" value={activeProfile.transform.presenceBoost} unit="dB" />
                <StatRow label="Compressione" value={`${activeProfile.transform.compressionRatio}:1`} />
              </div>
            </div>
          )}

          {tab === "analyze" && !activeProfile && (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-zinc-700">
              <p className="text-sm font-mono">Nessun profilo attivo da analizzare.</p>
            </div>
          )}

          {/* Error */}
          {state.error && (
            <div className="mt-4 px-4 py-3 rounded-xl bg-red-950/40 border border-red-900/40 text-red-400 text-xs font-mono">
              {state.error}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
