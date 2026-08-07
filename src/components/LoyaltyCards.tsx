import { useState, useEffect, useRef, useCallback } from "react";
import {
  newCardId,
  getUserId,
  fetchCloudCards,
  upsertCloudCard,
  deleteCloudCard,
  pushLocalCards,
} from "@/lib/loyaltyCardsSync";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
export type BarcodeFormat = "CODE128" | "EAN13" | "EAN8" | "UPCA";
export type CardCategory  =
  | "supermercato" | "farmacia" | "moda" | "elettronica"
  | "benzina"      | "libreria" | "ristorazione" | "sport" | "altro";

export interface LoyaltyCard {
  id:         string;
  name:       string;           // Store name
  cardNumber: string;           // Barcode number/code
  format:     BarcodeFormat;
  category:   CardCategory;
  gradient:   string;           // CSS gradient string
  textColor:  string;           // "light" | "dark"
  points:     number | null;    // Optional points balance
  expiry:     string | null;    // ISO date string
  notes:      string;
  createdAt:  string;
  updatedAt:  string;
  lastUsedAt?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Code 128 Barcode Engine
// ─────────────────────────────────────────────────────────────────────────────
// Bar patterns for Code 128 (binary string: 1=bar, 0=space, 11 modules each)
const C128: string[] = [
  "11011001100","11001101100","11001100110","10010011000","10010001100",
  "10001001100","10011001000","10011000100","10001100100","11001001000",
  "11001000100","11000100100","10110011100","10011011100","10011001110",
  "10111001100","10011101100","10011100110","11001110010","11001011100",
  "11001001110","11011100100","11001110100","11101101110","11101001100",
  "11100101100","11100100110","11101100100","11100110100","11100110010",
  "11011011000","11011000110","11000110110","10100011000","10001011000",
  "10001000110","10110001000","10001101000","10001100010","11010001000",
  "11000101000","11000100010","10110111000","10110001110","10001101110",
  "10111011000","10111000110","10001110110","11101110110","11010001110",
  "11000101110","11011101000","11011100010","11011101110","11101011000",
  "11101000110","11100010110","11101101000","11101100010","11100011010",
  "11101111010","11001000010","11110001010","10100110000","10100001100",
  "10010110000","10010000110","10000101100","10000100110","10110010000",
  "10110000100","10011010000","10011000010","10000110100","10000110010",
  "11000010010","11001010000","11110111010","11000010100","10001111010",
  "10100111100","10010111100","10010011110","10111100100","10011110100",
  "10011110010","11110100100","11110010100","11110010010","11011011110",
  "11011110110","11110110110","10101111000","10100011110","10001011110",
  "10111101000","10111100010","11110101000","11110100010","10111011110",
  "10111101110","11101011110","11110101110",
  "11010000100","11010010000","11010011100", // 103=StartA, 104=StartB, 105=StartC
];
const C128_STOP = "1100011101011"; // 13 modules

function encodeCode128(text: string): string {
  // Use Code 128B (supports ASCII 32-127)
  const clean = text.replace(/[^\x20-\x7E]/g, "").toUpperCase();
  if (!clean) return "";

  const vals: number[] = [];
  for (const ch of clean) {
    const code = ch.charCodeAt(0) - 32;
    if (code < 0 || code > 95) continue;
    vals.push(code);
  }
  if (!vals.length) return "";

  // Start B = 104, check = 104
  let checksum = 104;
  vals.forEach((v, i) => { checksum += (i + 1) * v; });
  checksum = checksum % 103;

  let bits = C128[104]; // Start B
  for (const v of vals)   bits += C128[v];
  bits += C128[checksum];
  bits += C128_STOP;
  return bits;
}

// EAN-13 encoder
const EAN13_L: Record<string, string> = {
  "0":"0001101","1":"0011001","2":"0010011","3":"0111101","4":"0100011",
  "5":"0110001","6":"0101111","7":"0111011","8":"0110111","9":"0001011",
};
const EAN13_G: Record<string, string> = {
  "0":"0100111","1":"0110011","2":"0011011","3":"0100001","4":"0011101",
  "5":"0111001","6":"0000101","7":"0010001","8":"0001001","9":"0010111",
};
const EAN13_R: Record<string, string> = {
  "0":"1110010","1":"1100110","2":"1101100","3":"1000010","4":"1011100",
  "5":"1001110","6":"1010000","7":"1000100","8":"1001000","9":"1110100",
};
const EAN13_PARITY = [
  "LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG",
  "LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL",
];

function encodeEAN13(code: string): string {
  const digits = code.replace(/\D/g, "").padStart(13,"0").slice(0,13);
  const first  = digits[0];
  const parity = EAN13_PARITY[parseInt(first)];
  let bits = "101"; // start guard
  for (let i = 1; i <= 6; i++) {
    bits += parity[i-1] === "L" ? EAN13_L[digits[i]] : EAN13_G[digits[i]];
  }
  bits += "01010"; // middle guard
  for (let i = 7; i <= 12; i++) bits += EAN13_R[digits[i]];
  bits += "101"; // end guard
  return bits;
}

function encodeBarcode(text: string, format: BarcodeFormat): string {
  switch (format) {
    case "EAN13": return encodeEAN13(text);
    case "EAN8":  return encodeEAN13(text.padStart(13,"0")); // simplified
    case "UPCA":  return encodeEAN13("0" + text);
    default:      return encodeCode128(text);
  }
}

function drawBarcode(
  canvas: HTMLCanvasElement,
  text:   string,
  format: BarcodeFormat,
  darkBg  = false
) {
  const bits = encodeBarcode(text, format);
  if (!bits) return;

  const ctx  = canvas.getContext("2d");
  if (!ctx)  return;

  const barW = Math.max(1, Math.floor(canvas.width / (bits.length + 20)));
  const totalW = bits.length * barW;
  const offsetX = Math.floor((canvas.width - totalW) / 2);
  const h = canvas.height;
  const barH = h - 32;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = darkBg ? "#1a1a2e" : "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = darkBg ? "#ffffff" : "#000000";
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === "1") {
      ctx.fillRect(offsetX + i * barW, 6, barW, barH);
    }
  }

  // Draw number below
  ctx.fillStyle = darkBg ? "#aaaacc" : "#333333";
  ctx.font = `bold ${Math.min(14, Math.floor(canvas.width / (text.length + 4)))}px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, h - 6);
}

// ─────────────────────────────────────────────────────────────────────────────
// Data & Presets
// ─────────────────────────────────────────────────────────────────────────────
const CATEGORY_META: Record<CardCategory, { icon: string; label: string }> = {
  supermercato: { icon: "🛒", label: "Supermercato" },
  farmacia:     { icon: "💊", label: "Farmacia"     },
  moda:         { icon: "👗", label: "Moda"         },
  elettronica:  { icon: "📱", label: "Elettronica"  },
  benzina:      { icon: "⛽", label: "Benzina"       },
  libreria:     { icon: "📚", label: "Libreria"     },
  ristorazione: { icon: "🍽️", label: "Ristorazione" },
  sport:        { icon: "🏃", label: "Sport"        },
  altro:        { icon: "🎫", label: "Altro"        },
};

const GRADIENTS: { label: string; value: string; text: string }[] = [
  { label: "Oceano",     value: "linear-gradient(135deg, #0f2027, #203a43, #2c5364)",   text: "light" },
  { label: "Aurora",     value: "linear-gradient(135deg, #1a1a2e, #16213e, #0f3460)",   text: "light" },
  { label: "Tramonto",   value: "linear-gradient(135deg, #b92b27, #1565c0)",             text: "light" },
  { label: "Foresta",    value: "linear-gradient(135deg, #1a472a, #2d6a4f, #40916c)",   text: "light" },
  { label: "Ametista",   value: "linear-gradient(135deg, #360033, #0b8793)",             text: "light" },
  { label: "Oro",        value: "linear-gradient(135deg, #b8860b, #daa520, #ffd700)",   text: "dark"  },
  { label: "Corallo",    value: "linear-gradient(135deg, #c0392b, #e74c3c, #ff6b6b)",   text: "light" },
  { label: "Slate",      value: "linear-gradient(135deg, #2c3e50, #4ca1af)",             text: "light" },
  { label: "Lavanda",    value: "linear-gradient(135deg, #654ea3, #eaafc8)",             text: "light" },
  { label: "Menta",      value: "linear-gradient(135deg, #11998e, #38ef7d)",             text: "dark"  },
  { label: "Antracite",  value: "linear-gradient(135deg, #232526, #414345)",             text: "light" },
  { label: "Cielo",      value: "linear-gradient(135deg, #0575e6, #02298a, #021b79)",   text: "light" },
];

const FORMATS: { value: BarcodeFormat; label: string }[] = [
  { value: "CODE128", label: "Code 128 (universale)" },
  { value: "EAN13",   label: "EAN-13 (prodotti EU)"  },
  { value: "EAN8",    label: "EAN-8 (compatto)"      },
  { value: "UPCA",    label: "UPC-A (prodotti USA)"  },
];

function genId() { return newCardId(); }
function now()   { return new Date().toISOString(); }

const SAMPLE_CARDS: LoyaltyCard[] = [
  {
    id: genId(), name: "Esselunga", cardNumber: "1234567890128",
    format: "EAN13", category: "supermercato",
    gradient: GRADIENTS[0].value, textColor: "light",
    points: 1480, expiry: null, notes: "",
    createdAt: now(), updatedAt: now(),
  },
  {
    id: genId(), name: "Farmacie Comunali", cardNumber: "FC0099887766",
    format: "CODE128", category: "farmacia",
    gradient: GRADIENTS[3].value, textColor: "light",
    points: 320, expiry: "2025-12-31", notes: "Sconto 10% su parafarmaci",
    createdAt: now(), updatedAt: now(),
  },
  {
    id: genId(), name: "Feltrinelli", cardNumber: "FELT-1234-ABCD",
    format: "CODE128", category: "libreria",
    gradient: GRADIENTS[2].value, textColor: "light",
    points: null, expiry: null, notes: "",
    createdAt: now(), updatedAt: now(),
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Barcode Canvas Component
// ─────────────────────────────────────────────────────────────────────────────
function BarcodeCanvas({
  code, format, width = 320, height = 100, darkBg = false, className = ""
}: {
  code: string; format: BarcodeFormat; width?: number; height?: number;
  darkBg?: boolean; className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current && code) drawBarcode(ref.current, code, format, darkBg);
  }, [code, format, width, height, darkBg]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      style={{ borderRadius: "8px", display: "block" }}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modal Component
// ─────────────────────────────────────────────────────────────────────────────
const EMPTY_CARD: Omit<LoyaltyCard, "id"|"createdAt"|"updatedAt"> = {
  name: "", cardNumber: "", format: "EAN13",
  category: "supermercato", gradient: GRADIENTS[0].value, textColor: "light",
  points: null, expiry: null, notes: "",
};

// ── Camera Barcode Scanner ──
function CameraScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch {
        setError("Fotocamera non disponibile. Controlla i permessi.");
      }
    })();
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  // Simple visual guide — user reads and types, or we try BarcodeDetector API
  useEffect(() => {
    if (!("BarcodeDetector" in window)) return;
    const video = videoRef.current;
    if (!video) return;
    let running = true;
    const detector = new (window as any).BarcodeDetector({
      formats: ["ean_13", "ean_8", "upc_a", "code_128", "qr_code"]
    });
    const scan = async () => {
      if (!running || video.readyState < 2) { if (running) requestAnimationFrame(scan); return; }
      try {
        const barcodes = await detector.detect(video);
        if (barcodes.length > 0) {
          onDetected(barcodes[0].rawValue);
          return;
        }
      } catch { /* ignore */ }
      if (running) requestAnimationFrame(scan);
    };
    scan();
    return () => { running = false; };
  }, [onDetected]);

  return (
    <div className="lc-camera-wrap">
      {error ? (
        <div className="lc-camera-error">
          <span>📷</span>
          <p>{error}</p>
          <button className="lc-btn lc-btn-ghost" onClick={onClose}>Chiudi</button>
        </div>
      ) : (
        <>
          <video ref={videoRef} className="lc-camera-video" playsInline muted />
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div className="lc-camera-overlay">
            <div className="lc-camera-guide" />
          </div>
          <div className="lc-camera-hint">
            Inquadra il codice a barre della tessera
          </div>
          <button className="lc-btn lc-btn-ghost lc-camera-close" onClick={onClose}>
            ✕ Chiudi fotocamera
          </button>
        </>
      )}
    </div>
  );
}

function CardModal({
  card, onSave, onClose
}: {
  card: Partial<LoyaltyCard> | null;
  onSave: (c: LoyaltyCard) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Omit<LoyaltyCard,"id"|"createdAt"|"updatedAt">>({
    ...EMPTY_CARD,
    ...(card ?? {}),
  });
  const isNew = !card?.id;
  const [showCamera, setShowCamera] = useState(false);

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.name.trim() || !form.cardNumber.trim()) return;
    const now_ = now();
    onSave({
      id:        card?.id ?? genId(),
      createdAt: card?.createdAt ?? now_,
      updatedAt: now_,
      ...form,
    });
  };

  const handleBarcodeDetected = useCallback((code: string) => {
    setForm(f => ({ ...f, cardNumber: code }));
    setShowCamera(false);
  }, []);

  const selGrad = GRADIENTS.find(g => g.value === form.gradient);

  return (
    <div className="lc-overlay" onClick={onClose}>
      <div className="lc-modal" onClick={e => e.stopPropagation()}>
        <div className="lc-modal-header">
          <span className="lc-modal-title">{isNew ? "➕ Nuova Tessera" : "✏️ Modifica Tessera"}</span>
          <button className="lc-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="lc-modal-body">
          {/* Camera Scanner — only for new cards */}
          {isNew && showCamera && (
            <CameraScanner onDetected={handleBarcodeDetected} onClose={() => setShowCamera(false)} />
          )}

          {/* Preview */}
          <div className="lc-preview-card" style={{ background: form.gradient }}>
            <div className="lc-preview-shimmer" />
            <div className={`lc-preview-content lc-text-${form.textColor}`}>
              <div className="lc-preview-category">
                {CATEGORY_META[form.category].icon} {CATEGORY_META[form.category].label}
              </div>
              <div className="lc-preview-name">{form.name || "Nome Negozio"}</div>
              <div className="lc-preview-number">{form.cardNumber || "Numero Tessera"}</div>
            </div>
          </div>

          {/* Camera scan button — only for new cards */}
          {isNew && !showCamera && (
            <button className="lc-btn lc-btn-scan" onClick={() => setShowCamera(true)}>
              📷 Scansiona codice a barre
            </button>
          )}

          <div className="lc-form-grid">
            {/* Name */}
            <label className="lc-label">Nome Negozio *</label>
            <input className="lc-input" placeholder="es. Esselunga, Zara, Decathlon…"
              value={form.name} onChange={e => set("name", e.target.value)} />

            {/* Card Number */}
            <label className="lc-label">Numero Tessera / Codice *</label>
            <input className="lc-input" placeholder="es. 1234567890128"
              value={form.cardNumber} onChange={e => set("cardNumber", e.target.value)} />

            {/* Format */}
            <label className="lc-label">Formato Codice a Barre</label>
            <select className="lc-input" value={form.format}
              onChange={e => set("format", e.target.value as BarcodeFormat)}>
              {FORMATS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>

            {/* Category */}
            <label className="lc-label">Categoria</label>
            <div className="lc-cat-grid">
              {(Object.entries(CATEGORY_META) as [CardCategory, {icon:string;label:string}][]).map(([k,v]) => (
                <button key={k}
                  className={`lc-cat-btn${form.category===k?" active":""}`}
                  onClick={() => set("category", k)}>
                  {v.icon}<span>{v.label}</span>
                </button>
              ))}
            </div>

            {/* Gradient */}
            <label className="lc-label">Colore Carta</label>
            <div className="lc-grad-grid">
              {GRADIENTS.map(g => (
                <div key={g.value}
                  className={`lc-grad-swatch${form.gradient===g.value?" active":""}`}
                  style={{ background: g.value }}
                  onClick={() => { set("gradient", g.value); set("textColor", g.text as "light"|"dark"); }}
                  title={g.label}
                />
              ))}
            </div>

            {/* Points */}
            <label className="lc-label">Punti (opzionale)</label>
            <input className="lc-input" type="number" placeholder="es. 1250"
              value={form.points ?? ""} onChange={e => set("points", e.target.value ? parseInt(e.target.value) : null)} />

            {/* Expiry */}
            <label className="lc-label">Scadenza (opzionale)</label>
            <input className="lc-input" type="date"
              value={form.expiry ?? ""} onChange={e => set("expiry", e.target.value || null)} />

            {/* Notes */}
            <label className="lc-label">Note</label>
            <textarea className="lc-input lc-textarea" placeholder="Vantaggi, sconti, condizioni…"
              value={form.notes} onChange={e => set("notes", e.target.value)} />
          </div>
        </div>

        <div className="lc-modal-footer">
          <button className="lc-btn lc-btn-ghost" onClick={onClose}>Annulla</button>
          <button className="lc-btn lc-btn-primary"
            disabled={!form.name.trim() || !form.cardNumber.trim()}
            onClick={handleSave}>
            {isNew ? "➕ Aggiungi" : "💾 Salva"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Fullscreen Barcode View
// ─────────────────────────────────────────────────────────────────────────────
function FullscreenBarcode({ card, onClose }: { card: LoyaltyCard; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) {
      drawBarcode(ref.current, card.cardNumber, card.format, false);
    }
  }, [card]);

  const isExpired = card.expiry && new Date(card.expiry) < new Date();

  return (
    <div className="lc-fullscreen" onClick={onClose}>
      <div className="lc-fullscreen-inner" onClick={e => e.stopPropagation()}>
        {/* Card info */}
        <div className="lc-fs-header" style={{ background: card.gradient }}>
          <div className="lc-fs-shimmer" />
          <div className={`lc-fs-info lc-text-${card.textColor}`}>
            <div className="lc-fs-cat">{CATEGORY_META[card.category].icon}</div>
            <div className="lc-fs-name">{card.name}</div>
            {card.points !== null && (
              <div className="lc-fs-points">⭐ {card.points.toLocaleString("it-IT")} punti</div>
            )}
            {card.expiry && (
              <div className={`lc-fs-expiry${isExpired?" expired":""}`}>
                {isExpired ? "⚠️ Scaduta" : `📅 Scade: ${new Date(card.expiry).toLocaleDateString("it-IT")}`}
              </div>
            )}
          </div>
        </div>

        {/* Barcode */}
        <div className="lc-fs-barcode-wrap">
          <canvas
            ref={ref}
            width={560}
            height={140}
            style={{ width: "100%", maxWidth: "560px", borderRadius: "8px", display: "block" }}
          />
          <div className="lc-fs-code">{card.cardNumber}</div>
          <div className="lc-fs-format">{card.format}</div>
        </div>

        {card.notes && (
          <div className="lc-fs-notes">📝 {card.notes}</div>
        )}

        <button className="lc-btn lc-btn-ghost lc-fs-close" onClick={onClose}>
          ✕ Chiudi
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Card Item
// ─────────────────────────────────────────────────────────────────────────────
function CardItem({
  card, onOpen, onEdit, onDelete
}: {
  card: LoyaltyCard;
  onOpen:   () => void;
  onEdit:   () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isExpired = card.expiry && new Date(card.expiry) < new Date();
  const expiresSoon = card.expiry && !isExpired && 
    (new Date(card.expiry).getTime() - Date.now()) < 30 * 24 * 60 * 60 * 1000;

  return (
    <div className="lc-card" onClick={onOpen}>
      {/* Gradient face */}
      <div className="lc-card-face" style={{ background: card.gradient }}>
        <div className="lc-card-shimmer" />
        <div className={`lc-card-top lc-text-${card.textColor}`}>
          <span className="lc-card-cat-icon">{CATEGORY_META[card.category].icon}</span>
          <div className="lc-card-menu-wrap" onClick={e => { e.stopPropagation(); setMenuOpen(m => !m); }}>
            <span className="lc-card-menu-btn">⋮</span>
            {menuOpen && (
              <div className="lc-card-menu" onClick={e => e.stopPropagation()}>
                <div className="lc-menu-item" onClick={() => { onEdit(); setMenuOpen(false); }}>
                  ✏️ Modifica
                </div>
                <div className="lc-menu-item lc-menu-item-del"
                  onClick={() => { if (window.confirm(`Eliminare "${card.name}"?`)) { onDelete(); } setMenuOpen(false); }}>
                  🗑️ Elimina
                </div>
              </div>
            )}
          </div>
        </div>
        <div className={`lc-card-name lc-text-${card.textColor}`}>{card.name}</div>
        <div className={`lc-card-number lc-text-${card.textColor}`}>{card.cardNumber}</div>
        <div className={`lc-card-bottom lc-text-${card.textColor}`}>
          {card.points !== null && <span>⭐ {card.points.toLocaleString("it-IT")} pt</span>}
          {isExpired   && <span className="lc-tag-expired">SCADUTA</span>}
          {expiresSoon && <span className="lc-tag-soon">Scade presto</span>}
          <span className="lc-card-tap">Tocca per mostrare →</span>
        </div>
      </div>

      {/* Barcode strip */}
      <div className="lc-card-barcode-strip">
        <BarcodeCanvas code={card.cardNumber} format={card.format} width={380} height={64} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
const LS_KEY = "loyalty_cards_v1";

function hasLocalCards(): boolean {
  try { return !!localStorage.getItem(LS_KEY); } catch { return false; }
}

function loadCards(): LoyaltyCard[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : SAMPLE_CARDS;
  } catch { return SAMPLE_CARDS; }
}

function saveCards(cards: LoyaltyCard[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cards)); } catch { /* noop */ }
}

export default function LoyaltyCards() {
  const [cards,       setCards]     = useState<LoyaltyCard[]>(loadCards);
  const [search,      setSearch]    = useState("");
  const [catFilter,   setCatFilter] = useState<CardCategory | "all">("all");
  const [modalCard,   setModalCard] = useState<Partial<LoyaltyCard> | null | false>(false);
  const [fullCard,    setFullCard]  = useState<LoyaltyCard | null>(null);
  const userIdRef = useRef<string | null>(null);

  // Local cache (offline / logged-out fallback)
  useEffect(() => { saveCards(cards); }, [cards]);

  // Cloud sync: the account is the source of truth, so the same cards appear
  // on every device (iPhone, Android, web) with the same login.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const uid = await getUserId();
        if (!mounted || !uid) return;
        userIdRef.current = uid;
        const cloud = await fetchCloudCards();
        if (!mounted) return;
        if (cloud.length > 0) {
          setCards(cloud);
          return;
        }
        // First sync for this account: migrate whatever is stored locally.
        const local = hasLocalCards() ? loadCards() : [];
        if (local.length > 0) {
          const migrated = await pushLocalCards(local, uid);
          if (mounted) setCards(migrated);
        }
      } catch (e) {
        console.error("Loyalty cards cloud sync failed:", e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = cards.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || c.cardNumber.toLowerCase().includes(q);
    const matchCat = catFilter === "all" || c.category === catFilter;
    return matchSearch && matchCat;
  }).sort((a, b) => {
    const ta = new Date(a.lastUsedAt || a.updatedAt || a.createdAt || 0).getTime();
    const tb = new Date(b.lastUsedAt || b.updatedAt || b.createdAt || 0).getTime();
    return tb - ta;
  });

  const markUsed = useCallback((id: string) => {
    const now = new Date().toISOString();
    let updated: LoyaltyCard | undefined;
    setCards(cs => cs.map(c => {
      if (c.id !== id) return c;
      updated = { ...c, lastUsedAt: now };
      return updated;
    }));
    const uid = userIdRef.current;
    if (uid && updated) void upsertCloudCard(updated, uid).catch(() => {});
  }, []);

  const saveCard = useCallback((card: LoyaltyCard) => {
    setCards(cs => {
      const idx = cs.findIndex(c => c.id === card.id);
      if (idx >= 0) { const n = [...cs]; n[idx] = card; return n; }
      return [card, ...cs];
    });
    setModalCard(false);
    const uid = userIdRef.current;
    if (uid) {
      void upsertCloudCard(card, uid)
        .then(newId => {
          if (newId !== card.id) {
            setCards(cs => cs.map(c => (c.id === card.id ? { ...c, id: newId } : c)));
          }
        })
        .catch(e => console.error("Salvataggio carta in cloud fallito:", e));
    }
  }, []);

  const deleteCard = useCallback((id: string) => {
    setCards(cs => cs.filter(c => c.id !== id));
    if (userIdRef.current) void deleteCloudCard(id).catch(() => {});
  }, []);

  const catCounts = cards.reduce<Record<string, number>>((acc, c) => {
    acc[c.category] = (acc[c.category] ?? 0) + 1;
    return acc;
  }, {});

  const expiredCount  = cards.filter(c => c.expiry && new Date(c.expiry) < new Date()).length;
  const totalPoints   = cards.reduce((s, c) => s + (c.points ?? 0), 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .lc-app {
          min-height: 100vh;
          background: #0e0e18;
          background-image:
            radial-gradient(ellipse at 10% 0%,   rgba(99,102,241,0.12) 0%, transparent 55%),
            radial-gradient(ellipse at 90% 100%,  rgba(244,114,182,0.08) 0%, transparent 50%);
          color: #e2e2f0;
          font-family: 'DM Sans', sans-serif;
          padding-bottom: 40px;
        }

        /* ── Header ── */
        .lc-header {
          padding: 28px 20px 20px;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          max-width: 780px;
          margin: 0 auto;
        }
        .lc-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(26px, 5vw, 38px);
          font-weight: 400;
          color: #fff;
          line-height: 1.1;
        }
        .lc-title-sub {
          font-size: 13px;
          color: #6366f1;
          letter-spacing: 0.5px;
          margin-top: 4px;
          font-weight: 500;
        }
        .lc-add-btn {
          flex-shrink: 0;
          background: linear-gradient(135deg, #0284c7, #06b6d4);
          border: none;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          padding: 12px 20px;
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 20px rgba(99,102,241,0.4);
          white-space: nowrap;
        }
        .lc-add-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(99,102,241,0.5); }
        .lc-add-btn:active { transform: translateY(0); }

        /* ── Stats bar ── */
        .lc-stats {
          display: flex;
          gap: 10px;
          padding: 0 20px 20px;
          max-width: 780px;
          margin: 0 auto;
          flex-wrap: wrap;
        }
        .lc-stat-chip {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          padding: 8px 14px;
          font-size: 12px;
          color: #9999cc;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }
        .lc-stat-chip strong { color: #fff; font-size: 15px; font-weight: 600; }
        .lc-stat-chip.warn { border-color: rgba(239,68,68,0.3); color: #f87171; }
        .lc-stat-chip.warn strong { color: #f87171; }

        /* ── Search & filter ── */
        .lc-search-wrap {
          padding: 0 20px 16px;
          max-width: 780px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .lc-search-input {
          width: 100%;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 14px;
          padding: 12px 18px 12px 44px;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          outline: none;
          transition: border-color 0.2s;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236366f1' stroke-width='2'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cpath d='m21 21-4.35-4.35'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: 14px center;
          background-size: 18px;
        }
        .lc-search-input::placeholder { color: rgba(255,255,255,0.3); }
        .lc-search-input:focus { border-color: rgba(99,102,241,0.5); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }

        .lc-filter-scroll {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding-bottom: 4px;
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .lc-filter-scroll::-webkit-scrollbar { display: none; }
        .lc-filter-pill {
          flex-shrink: 0;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 20px;
          padding: 6px 14px;
          font-size: 12px;
          color: #9999cc;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .lc-filter-pill:hover { border-color: rgba(99,102,241,0.4); color: #c4c4f0; }
        .lc-filter-pill.active {
          background: rgba(99,102,241,0.2);
          border-color: rgba(99,102,241,0.6);
          color: #a5b4fc;
          font-weight: 600;
        }

        /* ── Cards list ── */
        .lc-list {
          padding: 0 20px;
          max-width: 780px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .lc-empty {
          text-align: center;
          padding: 60px 20px;
          color: rgba(255,255,255,0.2);
        }
        .lc-empty-icon { font-size: 48px; margin-bottom: 12px; }
        .lc-empty-text { font-family: 'DM Serif Display', serif; font-size: 20px; color: rgba(255,255,255,0.35); }
        .lc-empty-sub  { font-size: 13px; margin-top: 6px; }

        /* ── Card ── */
        .lc-card {
          border-radius: 20px;
          overflow: hidden;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          box-shadow: 0 8px 32px rgba(0,0,0,0.4);
        }
        .lc-card:hover { transform: translateY(-3px); box-shadow: 0 16px 48px rgba(0,0,0,0.5); }
        .lc-card:active { transform: translateY(-1px); }

        .lc-card-face {
          position: relative;
          padding: 22px 22px 18px;
          min-height: 130px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
        }
        .lc-card-shimmer {
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.06) 50%, transparent 60%);
          pointer-events: none;
        }
        .lc-card-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          position: relative;
        }
        .lc-card-cat-icon { font-size: 22px; }
        .lc-card-name {
          font-family: 'DM Serif Display', serif;
          font-size: 22px;
          font-weight: 400;
          position: relative;
          text-shadow: 0 1px 4px rgba(0,0,0,0.3);
        }
        .lc-card-number {
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          opacity: 0.7;
          position: relative;
          letter-spacing: 1px;
          margin-top: 3px;
        }
        .lc-card-bottom {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
          position: relative;
          flex-wrap: wrap;
          opacity: 0.85;
        }
        .lc-card-tap { margin-left: auto; opacity: 0.5; font-size: 11px; }

        .lc-text-light { color: #ffffff; }
        .lc-text-dark  { color: #1a1a2e; }

        .lc-tag-expired { background: rgba(239,68,68,0.9); color: #fff; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; }
        .lc-tag-soon    { background: rgba(234,179,8,0.9);  color: #fff; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 700; }

        /* Card menu */
        .lc-card-menu-wrap { position: relative; }
        .lc-card-menu-btn {
          width: 30px; height: 30px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 50%;
          background: rgba(0,0,0,0.2);
          cursor: pointer;
          font-size: 18px;
          line-height: 1;
          transition: background 0.15s;
          user-select: none;
        }
        .lc-card-menu-btn:hover { background: rgba(0,0,0,0.4); }
        .lc-card-menu {
          position: absolute;
          top: 36px; right: 0;
          background: #1e1e30;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          overflow: hidden;
          z-index: 100;
          min-width: 140px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.5);
          animation: menuFade 0.15s ease;
        }
        @keyframes menuFade { from { opacity:0; transform:translateY(-6px) } }
        .lc-menu-item {
          padding: 11px 16px;
          font-size: 14px;
          color: #c8c8f0;
          cursor: pointer;
          transition: background 0.1s;
        }
        .lc-menu-item:hover { background: rgba(255,255,255,0.06); }
        .lc-menu-item-del { color: #f87171; }

        /* Barcode strip */
        .lc-card-barcode-strip {
          background: #fff;
          padding: 12px 16px 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* ── Fullscreen ── */
        .lc-fullscreen {
          position: fixed;
          inset: 0;
          background: rgba(8,8,16,0.96);
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(8px);
          padding: 20px;
          animation: fsIn 0.2s ease;
        }
        @keyframes fsIn { from { opacity:0 } }
        .lc-fullscreen-inner {
          width: 100%;
          max-width: 620px;
          border-radius: 24px;
          overflow: hidden;
          box-shadow: 0 40px 100px rgba(0,0,0,0.8);
        }
        .lc-fs-header {
          position: relative;
          padding: 28px 28px 24px;
          overflow: hidden;
        }
        .lc-fs-shimmer {
          position: absolute; inset: 0;
          background: linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%);
          pointer-events: none;
        }
        .lc-fs-info { position: relative; }
        .lc-fs-cat  { font-size: 32px; margin-bottom: 6px; }
        .lc-fs-name {
          font-family: 'DM Serif Display', serif;
          font-size: 32px;
          line-height: 1.1;
          text-shadow: 0 2px 8px rgba(0,0,0,0.3);
        }
        .lc-fs-points { font-size: 15px; margin-top: 8px; opacity: 0.85; font-weight: 500; }
        .lc-fs-expiry { font-size: 13px; margin-top: 4px; opacity: 0.75; }
        .lc-fs-expiry.expired { color: #f87171; font-weight: 600; opacity: 1; }

        .lc-fs-barcode-wrap {
          background: #fff;
          padding: 24px 20px 16px;
          text-align: center;
        }
        .lc-fs-code {
          font-family: 'JetBrains Mono', monospace;
          font-size: 18px;
          font-weight: 600;
          color: #111;
          margin-top: 10px;
          letter-spacing: 2px;
        }
        .lc-fs-format {
          font-size: 11px;
          color: #888;
          margin-top: 4px;
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        .lc-fs-notes {
          background: #13131f;
          padding: 14px 20px;
          font-size: 14px;
          color: #9999cc;
          border-top: 1px solid rgba(255,255,255,0.05);
        }
        .lc-fs-close {
          display: block;
          width: 100%;
          border-radius: 0 !important;
          padding: 16px !important;
          background: #13131f !important;
          border: none !important;
          border-top: 1px solid rgba(255,255,255,0.06) !important;
          font-size: 14px !important;
        }

        /* ── Modal ── */
        .lc-overlay {
          position: fixed;
          inset: 0;
          background: rgba(8,8,16,0.85);
          z-index: 300;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          backdrop-filter: blur(6px);
          animation: fsIn 0.18s ease;
        }
        .lc-modal {
          width: 100%;
          max-width: 540px;
          max-height: 90vh;
          background: #13131f;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 24px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 40px 100px rgba(0,0,0,0.7);
          animation: modalIn 0.22s cubic-bezier(0.34,1.3,0.64,1);
        }
        @keyframes modalIn { from { transform:scale(0.92); opacity:0 } }
        .lc-modal-header {
          padding: 20px 22px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
        }
        .lc-modal-title { font-family: 'DM Serif Display', serif; font-size: 20px; color: #fff; }
        .lc-modal-close {
          background: rgba(255,255,255,0.06); border: none; color: #888;
          width: 32px; height: 32px; border-radius: 50%; cursor: pointer;
          font-size: 14px; transition: all 0.15s; display: flex; align-items: center; justify-content: center;
        }
        .lc-modal-close:hover { background: rgba(255,255,255,0.12); color: #fff; }
        .lc-modal-body {
          overflow-y: auto;
          flex: 1;
          padding: 18px 22px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,0.1) transparent;
        }
        .lc-modal-footer {
          padding: 14px 22px;
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          border-top: 1px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
        }

        /* Preview card in modal */
        .lc-preview-card {
          border-radius: 16px;
          padding: 18px 20px 14px;
          position: relative;
          overflow: hidden;
          height: 110px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .lc-preview-shimmer {
          position: absolute; inset: 0;
          background: linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%);
          pointer-events: none;
        }
        .lc-preview-content { position: relative; }
        .lc-preview-category { font-size: 11px; letter-spacing: 1px; opacity: 0.7; text-transform: uppercase; font-weight: 600; }
        .lc-preview-name { font-family: 'DM Serif Display', serif; font-size: 22px; line-height: 1.1; margin-top: 4px; }
        .lc-preview-number { font-family: 'JetBrains Mono', monospace; font-size: 11px; opacity: 0.6; margin-top: 4px; }

        /* Form elements */
        .lc-form-grid { display: flex; flex-direction: column; gap: 8px; }
        .lc-label { font-size: 12px; font-weight: 600; color: #7878aa; letter-spacing: 0.5px; text-transform: uppercase; margin-top: 4px; }
        .lc-input {
          width: 100%;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          padding: 11px 14px;
          color: #e8e8f8;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
          appearance: none;
        }
        .lc-input:focus { border-color: rgba(99,102,241,0.5); box-shadow: 0 0 0 3px rgba(99,102,241,0.08); }
        .lc-textarea { min-height: 72px; resize: vertical; }

        .lc-cat-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
        }
        .lc-cat-btn {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 10px;
          padding: 8px 6px;
          cursor: pointer;
          color: #8888bb;
          font-size: 11px;
          font-family: 'DM Sans', sans-serif;
          display: flex; flex-direction: column; align-items: center; gap: 3px;
          transition: all 0.15s;
        }
        .lc-cat-btn span { font-size: 10px; letter-spacing: 0.3px; }
        .lc-cat-btn:hover { border-color: rgba(99,102,241,0.3); color: #c0c0f0; }
        .lc-cat-btn.active { background: rgba(99,102,241,0.15); border-color: rgba(99,102,241,0.5); color: #a5b4fc; }

        .lc-grad-grid {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .lc-grad-swatch {
          width: 36px; height: 36px;
          border-radius: 8px;
          cursor: pointer;
          border: 2px solid transparent;
          transition: all 0.15s;
        }
        .lc-grad-swatch:hover { transform: scale(1.1); }
        .lc-grad-swatch.active { border-color: #fff; box-shadow: 0 0 0 2px rgba(99,102,241,0.6); transform: scale(1.08); }

        /* Buttons */
        .lc-btn {
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          padding: 11px 22px;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.15s;
          border: none;
        }
        .lc-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .lc-btn-primary {
          background: linear-gradient(135deg, #0284c7, #06b6d4);
          color: #fff;
          box-shadow: 0 4px 16px rgba(99,102,241,0.35);
        }
        .lc-btn-primary:hover:not(:disabled) { box-shadow: 0 6px 20px rgba(99,102,241,0.5); transform: translateY(-1px); }
        .lc-btn-ghost {
          background: rgba(255,255,255,0.06);
          color: #9999bb;
          border: 1px solid rgba(255,255,255,0.08) !important;
        }
        .lc-btn-ghost:hover { background: rgba(255,255,255,0.1); color: #fff; }

        /* Scan button */
        .lc-btn-scan {
          width: 100%;
          background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.15));
          border: 1px dashed rgba(99,102,241,0.4) !important;
          color: #a5b4fc;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          padding: 14px 20px;
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .lc-btn-scan:hover { background: linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.25)); border-color: rgba(99,102,241,0.6) !important; }

        /* Camera */
        .lc-camera-wrap {
          position: relative;
          border-radius: 16px;
          overflow: hidden;
          background: #000;
          min-height: 200px;
        }
        .lc-camera-video {
          width: 100%;
          height: 220px;
          object-fit: cover;
          display: block;
        }
        .lc-camera-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .lc-camera-guide {
          width: 70%;
          height: 60px;
          border: 2px solid rgba(99,102,241,0.8);
          border-radius: 8px;
          box-shadow: 0 0 0 9999px rgba(0,0,0,0.4);
          animation: lcGuidePulse 2s ease-in-out infinite;
        }
        @keyframes lcGuidePulse {
          0%, 100% { border-color: rgba(99,102,241,0.8); }
          50% { border-color: rgba(139,92,246,1); }
        }
        .lc-camera-hint {
          position: absolute;
          bottom: 44px;
          left: 0; right: 0;
          text-align: center;
          font-size: 12px;
          color: rgba(255,255,255,0.7);
          text-shadow: 0 1px 4px rgba(0,0,0,0.8);
        }
        .lc-camera-close {
          position: absolute;
          bottom: 8px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 12px !important;
          padding: 6px 16px !important;
          border-radius: 20px !important;
          background: rgba(0,0,0,0.6) !important;
        }
        .lc-camera-error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 30px 20px;
          gap: 10px;
          color: #9999cc;
          font-size: 14px;
          text-align: center;
        }
        .lc-camera-error span { font-size: 32px; }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

        /* Input option dark style */
        option { background: #1e1e30; color: #e8e8f8; }
      `}</style>

      <div className="lc-app">
        {/* ── Fullscreen barcode ── */}
        {fullCard && (
          <FullscreenBarcode card={fullCard} onClose={() => setFullCard(null)} />
        )}

        {/* ── Modal ── */}
        {modalCard !== false && (
          <CardModal
            card={modalCard ?? null}
            onSave={saveCard}
            onClose={() => setModalCard(false)}
          />
        )}

        {/* ── Header ── */}
        <div className="lc-header">
          <div>
            <div className="lc-title">Le Mie Tessere</div>
            <div className="lc-title-sub">
              {cards.length} {cards.length === 1 ? "tessera salvata" : "tessere salvate"}
            </div>
          </div>
          <button className="lc-add-btn" onClick={() => setModalCard({})}>
            ＋ Aggiungi
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="lc-stats">
          <div className="lc-stat-chip">
            🎫 <strong>{cards.length}</strong> tessere
          </div>
          {totalPoints > 0 && (
            <div className="lc-stat-chip">
              ⭐ <strong>{totalPoints.toLocaleString("it-IT")}</strong> punti totali
            </div>
          )}
          {expiredCount > 0 && (
            <div className="lc-stat-chip warn">
              ⚠️ <strong>{expiredCount}</strong> scadut{expiredCount === 1 ? "a" : "e"}
            </div>
          )}
          {Object.entries(catCounts).map(([k, v]) => (
            <div key={k} className="lc-stat-chip">
              {CATEGORY_META[k as CardCategory].icon} <strong>{v}</strong>
            </div>
          ))}
        </div>

        {/* ── Search & filters ── */}
        <div className="lc-search-wrap">
          <input
            className="lc-search-input"
            placeholder="Cerca tessera o codice…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="lc-filter-scroll">
            <div className={`lc-filter-pill${catFilter==="all"?" active":""}`}
              onClick={() => setCatFilter("all")}>
              🃏 Tutte ({cards.length})
            </div>
            {(Object.entries(CATEGORY_META) as [CardCategory,{icon:string;label:string}][])
              .filter(([k]) => catCounts[k])
              .map(([k, v]) => (
                <div key={k}
                  className={`lc-filter-pill${catFilter===k?" active":""}`}
                  onClick={() => setCatFilter(k)}>
                  {v.icon} {v.label} ({catCounts[k]})
                </div>
              ))}
          </div>
        </div>

        {/* ── Card list ── */}
        <div className="lc-list">
          {filtered.length === 0 ? (
            <div className="lc-empty">
              <div className="lc-empty-icon">{search ? "🔍" : "🎫"}</div>
              <div className="lc-empty-text">
                {search ? "Nessuna tessera trovata" : "Nessuna tessera ancora"}
              </div>
              <div className="lc-empty-sub">
                {search
                  ? `Nessun risultato per "${search}"`
                  : "Premi ＋ Aggiungi per inserire la tua prima tessera"}
              </div>
            </div>
          ) : (
            filtered.map(card => (
              <CardItem
                key={card.id}
                card={card}
                onOpen={() => { markUsed(card.id); setFullCard(card); }}
                onEdit={() => setModalCard(card)}
                onDelete={() => deleteCard(card.id)}
              />
            ))
          )}
        </div>
      </div>
    </>
  );
}
