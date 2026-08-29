// src/components/VoiceCloneAgent.tsx
// Full Voice Clone Agent UI — React + TypeScript + Tailwind — no external APIs

import { useState, useRef, useEffect, useCallback } from "react";
import { useVoiceClone } from "@/hooks/useVoiceClone";
import { semitonesToLabel } from "@/utils/voiceTransformer";
import type { VoiceProfile } from "@/utils/voiceAnalyzer";
import { markVoiceCloneCompleted } from "@/components/VoiceCloneBanner";
import MicPermissionHelp from "@/components/MicPermissionHelp";
import {
  friendlyVoiceCloneError, saveVoiceCloneStatus,
  STAGE_LABEL, STAGE_HINT, STAGE_CLASS, type VoiceCloneStage,
} from "@/lib/voiceCloneStatus";



// ─── Icons ────────────────────────────────────────────────────────────────────
const Ic = {
  mic:     <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6 6c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>,
  stop:    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M6 6h12v12H6z"/></svg>,
  play:    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M8 5v14l11-7z"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>,
  dna:     <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M7.05 3.05C5.49 1.49 3 2.1 3 4v1c0 1.38 1.12 2.5 2.5 2.5H7V9H5.5C4.12 9 3 10.12 3 11.5v1c0 1.38 1.12 2.5 2.5 2.5H7v1.5H5.5C4.12 16.5 3 17.62 3 19v1c0 1.9 2.49 2.51 4.05.95L8.5 19.5V18h7v1.5l1.45 1.45C18.51 22.51 21 21.9 21 20v-1c0-1.38-1.12-2.5-2.5-2.5H17v-1.5h1.5c1.38 0 2.5-1.12 2.5-2.5v-1c0-1.38-1.12-2.5-2.5-2.5H17V9h1.5C19.88 9 21 7.88 21 6.5v-1c0-1.9-2.49-2.51-4.05-.95L15.5 6V7.5h-7V6zm0 0"/></svg>,
  wave:    <svg viewBox="0 0 80 24" fill="currentColor" className="w-10 h-6"><rect x="0" y="9" width="6" height="6" rx="3"/><rect x="10" y="5" width="6" height="14" rx="3"/><rect x="20" y="2" width="6" height="20" rx="3"/><rect x="30" y="7" width="6" height="10" rx="3"/><rect x="40" y="0" width="6" height="24" rx="3"/><rect x="50" y="4" width="6" height="16" rx="3"/><rect x="60" y="7" width="6" height="10" rx="3"/><rect x="70" y="10" width="6" height="4" rx="2"/></svg>,
  export:  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>,
  user:    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>,
  info:    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>,
};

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
      className="w-full rounded-lg"
      style={{ background: "transparent" }}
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
    const barW = W / data.length * 2;
    for (let i = 0; i < data.length / 2; i++) {
      const barH = (data[i] / 255) * H;
      const hue  = 180 + (i / data.length) * 60;
      ctx.fillStyle = `hsl(${hue}, 80%, 55%)`;
      ctx.fillRect(i * barW, H - barH, barW - 1, barH);
    }
  }, [data]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={48}
      className="w-full rounded-lg"
      style={{ background: "transparent" }}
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
    <button
      onClick={onSelect}
      className={`relative w-full text-left p-4 rounded-2xl border transition-all group
        ${active
          ? "border-cyan-500/60 bg-cyan-950/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
          : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"}`}
    >
      {active && (
        <span className="absolute inset-0 rounded-2xl border border-cyan-400/20 animate-pulse pointer-events-none" />
      )}

      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs
            ${active ? "bg-cyan-500/20 text-cyan-400" : "bg-zinc-800 text-zinc-400"}`}>
            {Ic.user}
          </div>
          <div>
            <p className={`text-sm font-semibold ${active ? "text-cyan-300" : "text-zinc-200"}`}>
              {profile.name}
            </p>
            <p className="text-[10px] text-zinc-600 font-mono">
              {new Date(profile.createdAt).toLocaleDateString("it-IT")} · {profile.sampleDurationSec}s
            </p>
          </div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-zinc-600
            hover:text-red-400 hover:bg-red-950/40 transition-all"
        >
          {Ic.trash}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "PITCH", value: `${profile.pitchMean > 0 ? Math.round(profile.pitchMean) : "—"} Hz`, color: pitchColor },
          { label: "TIPO",  value: pitchLabel, color: pitchColor },
          { label: "SHIFT", value: semitonesToLabel(profile.transform.pitchShiftSemitones), color: "text-amber-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="text-center p-2 rounded-lg bg-zinc-950/50">
            <p className="text-[9px] text-zinc-600 font-mono uppercase tracking-widest mb-0.5">{label}</p>
            <p className={`text-xs font-mono font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          `Rate ×${profile.transform.rate}`,
          `F-shift ×${profile.transform.formantShift}`,
          `Bass +${profile.transform.bassBoost}dB`,
        ].map(tag => (
          <span key={tag} className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500">
            {tag}
          </span>
        ))}
      </div>

      {active && (
        <div className="mt-2 flex items-center gap-1 text-[10px] text-cyan-500 font-mono">
          {Ic.check} ATTIVO
        </div>
      )}
    </button>
  );
}

// ─── Stat row ──────────────────────────────────────────────────────────────────
function StatRow({ label, value, unit = "" }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-zinc-900">
      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-600">{label}</span>
      <span className="text-xs font-mono text-cyan-300">
        {value}<span className="text-zinc-500 ml-1">{unit}</span>
      </span>
    </div>
  );
}

// ─── Progress ring ────────────────────────────────────────────────────────────
function ProgressRing({ pct, size = 64, stroke = 5, color = "#22d3ee" }: {
  pct: number; size?: number; stroke?: number; color?: string;
}) {
  const r   = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#18181b" strokeWidth={stroke} />
      <circle
        cx={size/2} cy={size/2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.3s ease" }}
      />
    </svg>
  );
}

// ─── Reading Texts ────────────────────────────────────────────────────────────
const READING_TEXTS = [
  {
    title: "Testo 1 — Le mie estati",
    body: `Ciao, mi chiamo Luca e questa è la mia voce. Oggi voglio raccontarvi qualcosa di speciale.

Quando ero bambino, passavo le estati nella campagna di casa nostra. Ricordo il profumo del pane appena sfornato che si diffondeva per tutta la casa già dalle prime ore del mattino. Mia madre si alzava sempre all'alba per prepararlo, e io la guardavo affascinato impastare la farina con le sue mani esperte.

Il giardino era il mio regno. C'erano alberi di mele, ciliegie e un grande noce sotto il quale mi rifugiavo nelle giornate più calde. Leggevo libri di avventura e sognavo di esplorare terre lontane. A volte mi addormentavo con il libro aperto sul petto, cullato dal canto delle cicale.

La sera, tutta la famiglia si riuniva intorno al grande tavolo di legno. Si parlava del più e del meno, si rideva, ci si raccontava storie. Mio nonno aveva sempre qualche aneddoto da condividere, episodi della sua gioventù che sembravano usciti da un film d'altri tempi.

Ho imparato tanto in quelle estati. Ho imparato che la felicità sta nelle piccole cose: una passeggiata al tramonto, il sapore di un pomodoro appena colto dall'orto, il suono delle risate condivise. Ho imparato che il tempo passato con le persone che amiamo è il tesoro più prezioso che abbiamo.

Ora che sono adulto, cerco di portare con me questi insegnamenti. Ogni volta che sento il profumo del pane, ogni volta che vedo un vecchio noce, i ricordi tornano vividi. E mi ricordano chi sono e da dove vengo.

La memoria è un dono straordinario. Ci permette di rivivere momenti speciali, di tenere vicine le persone che non ci sono più, di tramandare storie e tradizioni. Per questo ho deciso di preservare la mia voce, i miei ricordi, le mie emozioni. Perché un giorno, qualcuno potrà ascoltare queste parole e sentirsi vicino a me.

Grazie per aver ascoltato la mia storia. Spero che anche voi abbiate ricordi preziosi da custodire e condividere.`,
  },
  {
    title: "Testo 2 — Tecnologia e vita quotidiana",
    body: `Buongiorno a tutti, oggi vi parlo di come la tecnologia ha trasformato la nostra vita quotidiana.

Ogni mattina, la prima cosa che faccio è controllare le notifiche sul mio smartphone. Apro l'app del meteo per vedere le previsioni, poi do un'occhiata ai social network: Instagram, LinkedIn, TikTok. Il feed è pieno di contenuti interessanti: tutorial, podcast, video in streaming.

Il mio workflow quotidiano inizia con una video call su Zoom o Microsoft Teams. Condividiamo lo schermo, facciamo brainstorming, usiamo tool collaborativi come Notion e Trello. Il project management è diventato tutto digitale. Salviamo i file sul cloud, facciamo backup automatici, e tutto è sincronizzato in real time.

Dopo il meeting, controllo le email e rispondo ai messaggi su Slack. Uso ChatGPT e altri strumenti di intelligenza artificiale per velocizzare il mio lavoro. Il machine learning sta rivoluzionando ogni settore: dal marketing all'healthcare, dalla fintech all'e-commerce.

A pranzo ordino spesso con le app di food delivery: Deliveroo, Glovo, Just Eat. Pago con Apple Pay o Google Pay, tutto contactless. Nel pomeriggio, se ho bisogno di concentrazione, metto le cuffie bluetooth e ascolto una playlist lo-fi su Spotify.

La sera mi rilasso guardando serie TV in streaming su Netflix o Amazon Prime. A volte faccio gaming online con gli amici, usando Discord per comunicare. L'home entertainment è completamente cambiato rispetto a qualche anno fa.

Per restare in forma uso app di fitness tracking e smartwatch che monitorano i miei step, le calorie e la qualità del sonno. Ho anche dispositivi smart home: Alexa, luci wireless, termostato intelligente. L'Internet of Things rende tutto più comodo.

La cybersecurity è fondamentale: uso password manager, autenticazione a due fattori, e VPN quando navigo su reti pubbliche. I data breach sono sempre più frequenti, quindi è importante proteggere la propria privacy online.

Il futuro è già qui: blockchain, criptovalute, realtà virtuale, metaverso. La digital transformation non si ferma. Dobbiamo restare aggiornati, fare upskilling continuo, essere lifelong learners.

Grazie per aver seguito questo overview del mondo tech. Stay tuned per altri contenuti!`,
  },
];

function ReadingTexts() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-2">
      <p className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest mb-1 flex items-center gap-1">
        {Ic.info} Leggi uno di questi testi ad alta voce (~3 min)
      </p>
      {READING_TEXTS.map((t, i) => (
        <div key={i} className="rounded-xl border border-zinc-800 bg-zinc-950/60 overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-zinc-900/60 transition-all"
          >
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">{t.title}</span>
            <svg viewBox="0 0 24 24" fill="currentColor" className={`w-4 h-4 text-zinc-600 transition-transform duration-300 ${open === i ? "rotate-180" : ""}`}><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>
          </button>
          {open === i && (
            <div className="px-3 pb-3">
              <p className="text-[11px] text-zinc-400 font-mono leading-relaxed whitespace-pre-line">
                {t.body}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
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

  const [tab, setTab]         = useState<"record" | "profiles" | "synth" | "analyze">("record");
  const [profileName, setProfileName] = useState("");
  const [synthText, setSynthText]     = useState("");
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
    // Voice clone completed → never show the onboarding banner again (cloud-synced)
    if (state.profiles.length > 0) {
      void markVoiceCloneCompleted().catch(() => {});
    }
  }, [state.profiles]);


  const handleCreateProfile = useCallback(() => {
    createProfile(profileName || `Voce ${new Date().toLocaleTimeString("it-IT")}`);
    setProfileName("");
  }, [profileName, createProfile]);

  const handleSynth = useCallback(() => {
    speakWithClone(synthText);
  }, [synthText, speakWithClone]);

  const isRecording = state.recordingStatus === "recording";
  const isProcessing = state.recordingStatus === "processing";
  const isSpeaking  = state.playbackStatus === "playing" || state.playbackStatus === "generating" || state.playbackStatus === "transforming";

  // ── Stato di avanzamento (condiviso col banner in home) ────────────────────
  const stage: VoiceCloneStage =
    state.recordingStatus === "error" || state.playbackStatus === "error" ? "error"
    : state.profiles.length > 0 ? "completed"
    : state.recordingStatus === "processing" ? "processing"
    : state.recordingStatus === "ready" ? "queued"
    : state.recordingStatus === "recording" ? "processing"
    : "not_started";

  const lastStageRef = useRef<string>("");
  useEffect(() => {
    const signature = `${stage}|${state.error ?? ""}`;
    if (lastStageRef.current === signature) return;
    lastStageRef.current = signature;
    if (stage === "completed") return; // gestito da markVoiceCloneCompleted
    void saveVoiceCloneStatus({
      stage,
      message: stage === "error" ? (state.error ?? undefined) : undefined,
    }).catch(() => {});
  }, [stage, state.error]);



  const statusColor = {
    idle:         "text-zinc-500",
    recording:    "text-red-400",
    processing:   "text-amber-400",
    ready:        "text-emerald-400",
    error:        "text-red-500",
  }[state.recordingStatus] ?? "text-zinc-500";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;700&family=Syne:wght@400;700;800&display=swap');
        @keyframes rec-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
        @keyframes scan { from{background-position:0 0} to{background-position:0 100%} }
        @keyframes shimmer { 0%{background-position:-200%} 100%{background-position:200%} }
      `}</style>

      <div className="min-h-screen bg-[#070808] text-zinc-100 flex flex-col"
           style={{ fontFamily: "'Syne', sans-serif" }}>

        {/* Scanline overlay */}
        <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-50"
             style={{
               backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,.4) 2px, rgba(255,255,255,.4) 4px)",
               backgroundSize: "100% 4px",
             }} />

        {/* Header */}
        <header className="border-b border-cyan-950/60 bg-[#070808]/95 backdrop-blur-sm px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <div className={`relative w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-800/40
              flex items-center justify-center text-cyan-400
              ${isRecording ? "shadow-[0_0_20px_rgba(6,182,212,0.4)]" : ""}`}>
              {Ic.dna}
              {isRecording && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"
                      style={{ animation: "rec-pulse 1s ease-in-out infinite" }} />
              )}
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-none"
                  style={{ fontFamily: "'Syne', sans-serif" }}>
                VOICE<span className="text-cyan-400">CLONE</span>
              </h1>
              <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-[0.2em] mt-0.5">
                No API · Web Audio API · Browser Native
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900 text-xs font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${isRecording ? "bg-red-500" : "bg-zinc-600"}`}
                    style={isRecording ? { animation: "rec-pulse 1s ease-in-out infinite" } : {}} />
              <span className={statusColor}>{state.recordingStatus.toUpperCase()}</span>
            </div>
            <div className="px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900 text-[10px] font-mono text-zinc-500">
              {state.profileCount} profil{state.profileCount === 1 ? "o" : "i"}
            </div>
          </div>
        </header>

        {/* Tabs */}
        <div className="border-b border-zinc-900 px-6">
          <div className="flex gap-0">
            {(["record","profiles","synth","analyze"] as const).map(t => {
              const labels = { record: "01 · REGISTRA", profiles: "02 · PROFILI", synth: "03 · SINTETIZZA", analyze: "04 · ANALISI" };
              return (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-5 py-3 text-[10px] font-mono tracking-[0.15em] uppercase border-b-2 transition-all
                    ${tab === t ? "border-cyan-500 text-cyan-400" : "border-transparent text-zinc-600 hover:text-zinc-400"}`}>
                  {labels[t]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <main className="flex-1 p-6 max-w-5xl mx-auto w-full">

          {/* Stato di avanzamento del clone vocale */}
          <div className={`mb-5 p-4 rounded-2xl border flex items-start gap-3 ${STAGE_CLASS[stage]}`}>
            <div className="mt-0.5">
              {stage === "processing"
                ? <span className="block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                : Ic.info}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-widest font-bold">
                Stato: {STAGE_LABEL[stage]}
              </p>
              <p className="text-xs mt-1 opacity-90">
                {stage === "error" ? friendlyVoiceCloneError(state.error) : STAGE_HINT[stage]}
              </p>
              {(stage === "processing" || stage === "queued") && (
                <div className="mt-2 h-1.5 bg-black/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-current rounded-full transition-all duration-500"
                    style={{ width: `${stage === "queued" ? 10 : Math.max(10, state.analysisProgress)}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {state.micDenied && (
            <div className="mb-5">
              <MicPermissionHelp onRetry={startRecording} />
            </div>
          )}



          {/* TAB: RECORD */}
          {tab === "record" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

                <div className="lg:col-span-2 space-y-5">
                  <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-4">
                    <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Campione vocale</h2>

                    <div className="flex items-center gap-4">
                      <div className="relative flex items-center justify-center">
                        <ProgressRing
                          pct={Math.min(100, (state.recordingSeconds / 30) * 100)}
                          color={isRecording ? "#ef4444" : "#22d3ee"}
                        />
                        <div className="absolute text-center">
                          <p className="text-lg font-mono font-bold leading-none text-zinc-200">
                            {String(Math.floor(state.recordingSeconds / 60)).padStart(2,"0")}:{String(state.recordingSeconds % 60).padStart(2,"0")}
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-zinc-300 mb-1">
                          {isRecording ? "Registrazione in corso…" : isRecordingReady ? "Pronto per analisi" : "Premi per iniziare"}
                        </p>
                        <p className="text-[10px] text-zinc-600 font-mono">
                          Min {MIN_RECORDING_SEC}s · Max 120s
                        </p>
                        {isRecording && !minDurationMet && (
                          <p className="text-[10px] text-amber-500 mt-1 font-mono">
                            Registra ancora {MIN_RECORDING_SEC - state.recordingSeconds}s…
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3">
                      {!isRecording ? (
                        <button
                          onClick={startRecording}
                          disabled={!canRecord || isProcessing}
                          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl
                            bg-red-950/40 border border-red-900/60 text-red-400 font-mono text-sm
                            hover:bg-red-950/70 hover:border-red-700 transition-all
                            disabled:opacity-40 disabled:cursor-not-allowed
                            shadow-[0_0_12px_rgba(239,68,68,0.1)]"
                        >
                          {Ic.mic} REC
                        </button>
                      ) : (
                        <button
                          onClick={stopRecording}
                          disabled={!minDurationMet}
                          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl
                            bg-red-500 border border-red-400 text-white font-mono text-sm
                            hover:bg-red-400 transition-all disabled:opacity-40
                            shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                          style={{ animation: "rec-pulse 2s ease-in-out infinite" }}
                        >
                          {Ic.stop} STOP
                        </button>
                      )}
                    </div>

                    <ReadingTexts />
                  </div>

                  {isProcessing && (
                    <div className="p-4 rounded-2xl border border-amber-900/40 bg-amber-950/20 space-y-3">
                      <p className="text-xs font-mono text-amber-400">ANALISI IN CORSO…</p>
                      <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full transition-all duration-500"
                             style={{ width: `${state.analysisProgress}%` }} />
                      </div>
                      <p className="text-[10px] text-zinc-600 font-mono">
                        Estrazione pitch · formanti · spettro · prosodia
                      </p>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-3 space-y-4">
                  <div className="p-4 rounded-2xl border border-zinc-800 bg-zinc-900/30">
                    <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest mb-3">
                      Forma d'onda — tempo
                    </p>
                    <WaveformCanvas
                      data={state.waveform?.timeDomain ?? null}
                      color={isRecording ? "#ef4444" : "#22d3ee"}
                    />
                  </div>

                  <div className="p-4 rounded-2xl border border-zinc-800 bg-zinc-900/30">
                    <p className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest mb-3">
                      Spettro — frequenza
                    </p>
                    <SpectrumCanvas data={state.waveform?.frequencyData ?? null} />
                  </div>

                  {isRecordingReady && (
                    <div className="p-5 rounded-2xl border border-emerald-900/40 bg-emerald-950/20 space-y-3">
                      <p className="text-xs font-mono text-emerald-400">✓ REGISTRAZIONE COMPLETATA</p>
                      <div className="flex gap-3">
                        <input
                          ref={nameInputRef}
                          value={profileName}
                          onChange={e => setProfileName(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && handleCreateProfile()}
                          placeholder="Nome del profilo (es: Mario)"
                          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5
                            text-sm text-zinc-200 placeholder:text-zinc-700 focus:outline-none
                            focus:border-emerald-500/60 font-mono"
                        />
                        <button
                          onClick={handleCreateProfile}
                          disabled={isProcessing}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 border border-emerald-500
                            text-white text-sm font-mono hover:bg-emerald-500 transition-all
                            disabled:opacity-50 shadow-[0_0_12px_rgba(5,150,105,0.3)]"
                        >
                          CREA
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PROFILES */}
          {tab === "profiles" && (
            <div className="space-y-5">
              {state.profiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4 text-zinc-700">
                  <div className="text-6xl opacity-20">{Ic.dna}</div>
                  <p className="text-sm font-mono">Nessun profilo vocale creato.</p>
                  <button onClick={() => setTab("record")}
                    className="px-5 py-2.5 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-cyan-400 text-xs font-mono hover:bg-cyan-950/70 transition-all">
                    + REGISTRA ORA
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {state.profiles.map(p => (
                    <ProfileCard
                      key={p.id}
                      profile={p}
                      active={state.activeProfileId === p.id}
                      onSelect={() => selectProfile(p.id)}
                      onDelete={() => removeProfile(p.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: SYNTH */}
          {tab === "synth" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Testo da sintetizzare</h2>
                    {activeProfile && (
                      <span className="text-[10px] font-mono text-cyan-500 flex items-center gap-1">
                        {Ic.check} {activeProfile.name}
                      </span>
                    )}
                  </div>

                  <textarea
                    value={synthText}
                    onChange={e => setSynthText(e.target.value)}
                    placeholder="Scrivi il testo che verrà letto con la voce clonata…"
                    rows={6}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3
                      text-sm text-zinc-200 placeholder:text-zinc-700 resize-none
                      focus:outline-none focus:border-cyan-500/40 leading-relaxed"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  />

                  {isSpeaking && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-cyan-950/20 border border-cyan-900/40">
                      <div className="flex gap-1">
                        {[0,1,2,3,4].map(i => (
                          <div key={i} className="w-1 bg-cyan-400 rounded-full"
                               style={{
                                 height: "20px",
                                 animation: `rec-pulse ${0.4+i*0.1}s ease-in-out infinite alternate`,
                                 animationDelay: `${i*80}ms`,
                               }} />
                        ))}
                      </div>
                      <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                        {state.playbackStatus === "generating"   && "Generazione TTS…"}
                        {state.playbackStatus === "transforming" && "Applicazione profilo…"}
                        {state.playbackStatus === "playing"      && "Riproduzione in corso…"}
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
                        shadow-[0_0_20px_rgba(6,182,212,0.2)]"
                    >
                      {Ic.play} SINTETIZZA CON CLONE
                    </button>
                    {state.lastOutputUrl && (
                      <a href={state.lastOutputUrl} download="voice-clone-output.wav"
                        className="px-4 py-3 rounded-xl border border-zinc-700 bg-zinc-900
                          text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-all flex items-center gap-2 text-sm font-mono">
                        {Ic.export} WAV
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

              <div className="space-y-4">
                {activeProfile ? (
                  <div className="p-5 rounded-2xl border border-cyan-900/40 bg-cyan-950/10 space-y-4">
                    <h3 className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Profilo attivo</h3>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-cyan-950 border border-cyan-800/40 flex items-center justify-center text-cyan-400">
                        {Ic.user}
                      </div>
                      <div>
                        <p className="font-bold text-cyan-300">{activeProfile.name}</p>
                        <p className="text-[10px] text-zinc-600 font-mono">{activeProfile.sampleDurationSec}s di campione</p>
                      </div>
                    </div>
                    <div className="space-y-0">
                      <StatRow label="Pitch medio"   value={activeProfile.pitchMean > 0 ? Math.round(activeProfile.pitchMean) : "—"} unit="Hz" />
                      <StatRow label="Pitch shift"   value={semitonesToLabel(activeProfile.transform.pitchShiftSemitones)} />
                      <StatRow label="Velocità"      value={`×${activeProfile.transform.rate}`} />
                      <StatRow label="Form. shift"   value={`×${activeProfile.transform.formantShift}`} />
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

          {/* TAB: ANALYZE */}
          {tab === "analyze" && activeProfile && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Pitch (F0)</h3>
                <StatRow label="Media"       value={`${activeProfile.pitchMean}`}   unit="Hz" />
                <StatRow label="Mediana"     value={`${activeProfile.pitchMedian}`} unit="Hz" />
                <StatRow label="Dev. std"    value={`${activeProfile.pitchStd}`}    unit="Hz" />
                <StatRow label="Min"         value={`${activeProfile.pitchMin}`}    unit="Hz" />
                <StatRow label="Max"         value={`${activeProfile.pitchMax}`}    unit="Hz" />
                <StatRow label="Range"       value={`${activeProfile.pitchRange}`}  unit="Hz" />
                <StatRow label="Voiced %"    value={`${Math.round(activeProfile.voicedRatio*100)}`} unit="%" />
              </div>

              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Formanti vocali</h3>
                <StatRow label="F1 (apertura)" value={`${activeProfile.formants.F1}`} unit="Hz" />
                <StatRow label="F2 (lingua)"   value={`${activeProfile.formants.F2}`} unit="Hz" />
                <StatRow label="F3 (timbro)"   value={`${activeProfile.formants.F3}`} unit="Hz" />
                <StatRow label="Centroide"      value={`${activeProfile.spectralCentroid}`} unit="Hz" />
                <StatRow label="Rolloff 85%"    value={`${activeProfile.spectralRolloff}`}  unit="Hz" />
                <StatRow label="ZCR"            value={`${activeProfile.zeroCrossingRate}`} />
              </div>

              <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
                <h3 className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Dinamica & Trasformazione</h3>
                <StatRow label="RMS energia"      value={`${activeProfile.rmsEnergy}`} />
                <StatRow label="Dyn. range"        value={`${activeProfile.dynamicRange}`} unit="dB" />
                <StatRow label="Velocità sillabe"  value={`${activeProfile.speakingRateSyllPerSec}`} unit="sill/s" />
                <StatRow label="Pitch shift"        value={semitonesToLabel(activeProfile.transform.pitchShiftSemitones)} />
                <StatRow label="Formant shift"      value={`×${activeProfile.transform.formantShift}`} />
                <StatRow label="Bass boost"         value={`${activeProfile.transform.bassBoost}`} unit="dB" />
                <StatRow label="Presence"           value={`${activeProfile.transform.presenceBoost}`} unit="dB" />
                <StatRow label="Compressione"       value={`${activeProfile.transform.compressionRatio}:1`} />
              </div>
            </div>
          )}

          {tab === "analyze" && !activeProfile && (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-zinc-700">
              <p className="text-sm font-mono">Nessun profilo attivo da analizzare.</p>
            </div>
          )}

          {state.error && (
            <div className="mt-4 px-4 py-3 rounded-xl bg-red-950/40 border border-red-900/40 text-red-400 text-xs font-mono space-y-1">
              <p className="font-bold uppercase tracking-widest">Errore</p>
              <p>{friendlyVoiceCloneError(state.error)}</p>
              <p className="text-[10px] text-zinc-500">Dettaglio tecnico: {state.error}</p>
            </div>
          )}

        </main>
      </div>
    </>
  );
}
