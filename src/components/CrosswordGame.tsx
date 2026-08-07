import { useState, useEffect, useCallback, useRef, KeyboardEvent } from "react";
import { PREF_KEYS, hydrate, persist, readLocal } from "@/lib/userPreferences";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type Direction   = "across" | "down";
type GridSize    = "small" | "medium" | "large";
type CellState   = "empty" | "correct" | "wrong" | "revealed";

interface CellData   { letter: string; isBlack: boolean; number: number | null }
interface PlacedWord { word: string; clue: string; row: number; col: number; direction: Direction; number: number }
interface Puzzle     { grid: CellData[][]; acrossClues: PlacedWord[]; downClues: PlacedWord[]; size: number }

interface UserCell { input: string; state: CellState }

const CROSSWORD_LS = "crosswordSavedGame";
type CrosswordSaved = {
  sizeKey: GridSize;
  puzzle: Puzzle;
  userGrid: UserCell[][];
  timer: number;
  checked: boolean;
  won: boolean;
  score: { correct: number; total: number } | null;
};


// ─────────────────────────────────────────────────────────────────────────────
// Embedded generator (no backend required; works standalone)
// ─────────────────────────────────────────────────────────────────────────────
interface WordEntry { word: string; clue: string }
type RawGrid = (string | null)[][];

const WORD_BANK: WordEntry[] = [
  { word:"ALA",        clue:"Parte laterale di un uccello" },
  { word:"APE",        clue:"Insetto produttore di miele" },
  { word:"ORO",        clue:"Metallo prezioso giallo" },
  { word:"ERA",        clue:"Periodo storico prolungato" },
  { word:"ORA",        clue:"Unità di tempo pari a 60 minuti" },
  { word:"VIA",        clue:"Strada o percorso" },
  { word:"UNO",        clue:"Il primo numero naturale" },
  { word:"ECO",        clue:"Riflessione del suono" },
  { word:"OCA",        clue:"Volatile simile all'anatra" },
  { word:"IRA",        clue:"Sentimento di forte rabbia" },
  { word:"ZIO",        clue:"Fratello del padre o della madre" },
  { word:"NEO",        clue:"Piccola macchia cutanea scura" },
  { word:"BOA",        clue:"Grande serpente costrittore" },
  { word:"SOL",        clue:"Nota musicale, quinta della scala" },
  { word:"TRE",        clue:"Numero successivo al due" },
  { word:"RIO",        clue:"Piccolo corso d'acqua" },
  { word:"LUNA",       clue:"Satellite naturale della Terra" },
  { word:"MARE",       clue:"Grande distesa d'acqua salata" },
  { word:"SOLE",       clue:"La nostra stella più vicina" },
  { word:"VINO",       clue:"Bevanda alcolica ottenuta dall'uva" },
  { word:"ROSA",       clue:"Fiore con spine profumato" },
  { word:"PANE",       clue:"Alimento base fatto di farina" },
  { word:"CASA",       clue:"Edificio in cui si abita" },
  { word:"MANO",       clue:"Arto terminale del braccio" },
  { word:"ANNO",       clue:"Periodo di 365 giorni" },
  { word:"NEVE",       clue:"Precipitazione bianca invernale" },
  { word:"LAGO",       clue:"Specchio d'acqua dolce naturale" },
  { word:"NUBE",       clue:"Ammasso di vapore acqueo nel cielo" },
  { word:"ORSO",       clue:"Grande mammifero dei boschi" },
  { word:"TORO",       clue:"Bovino maschio adulto" },
  { word:"LUCE",       clue:"Radiazione visibile dall'occhio umano" },
  { word:"RETE",       clue:"Struttura a maglie intrecciate" },
  { word:"DITO",       clue:"Estremità della mano" },
  { word:"GELO",       clue:"Temperatura sotto zero gradi" },
  { word:"ERBA",       clue:"Pianta bassa dei prati" },
  { word:"ONDA",       clue:"Movimento del mare" },
  { word:"ARIA",       clue:"Miscela di gas che respiriamo" },
  { word:"FARO",       clue:"Torre luminosa per i marinai" },
  { word:"UOVO",       clue:"Prodotto della gallina" },
  { word:"MELA",       clue:"Frutto rotondo rosso o verde" },
  { word:"VELA",       clue:"Tessuto che cattura il vento in barca" },
  { word:"RAMO",       clue:"Parte laterale di un albero" },
  { word:"FUMO",       clue:"Gas scuro che sale dal fuoco" },
  { word:"FICO",       clue:"Frutto dolce estivo con semi" },
  { word:"FIUME",      clue:"Corso d'acqua dolce verso il mare" },
  { word:"PORTO",      clue:"Approdo sicuro per le navi" },
  { word:"CAMPO",      clue:"Terreno coltivato o sportivo" },
  { word:"BOSCO",      clue:"Area alberata meno estesa di una foresta" },
  { word:"PONTE",      clue:"Struttura che attraversa un ostacolo" },
  { word:"SCALA",      clue:"Serie di gradini per salire o scendere" },
  { word:"TORTA",      clue:"Dolce da forno per le feste" },
  { word:"LIBRO",      clue:"Opera a stampa rilegata" },
  { word:"FIORE",      clue:"Organo riproduttivo colorato delle piante" },
  { word:"FERRO",      clue:"Metallo magnetico usato in edilizia" },
  { word:"CANTO",      clue:"Produzione di suoni con la voce" },
  { word:"NOTTE",      clue:"Periodo di buio tra tramonto e alba" },
  { word:"MONTE",      clue:"Rilievo naturale del terreno" },
  { word:"TERRA",      clue:"Il nostro pianeta o il suolo" },
  { word:"FUOCO",      clue:"Calore e luce della combustione" },
  { word:"VETRO",      clue:"Materiale trasparente e fragile" },
  { word:"PORTA",      clue:"Apertura con battente in una parete" },
  { word:"MIELE",      clue:"Dolce prodotto dalle api" },
  { word:"PISTA",      clue:"Percorso per gare o aerei" },
  { word:"VIOLA",      clue:"Colore tra il blu e il rosso" },
  { word:"TIGRE",      clue:"Felino a strisce bianche e nere" },
  { word:"MENTE",      clue:"Sede del pensiero umano" },
  { word:"PIUMA",      clue:"Rivestimento corporeo degli uccelli" },
  { word:"PUNTO",      clue:"Segno grafico di fine frase" },
  { word:"VENTO",      clue:"Movimento dell'aria atmosferica" },
  { word:"AMORE",      clue:"Sentimento profondo di affetto" },
  { word:"CITTA",      clue:"Grande centro abitato urbano" },
  { word:"ALBERO",     clue:"Pianta con fusto legnoso alto" },
  { word:"ITALIA",     clue:"Paese a forma di stivale nel Mediterraneo" },
  { word:"NATURA",     clue:"L'insieme del mondo naturale" },
  { word:"MUSICA",     clue:"Arte dei suoni organizzati nel tempo" },
  { word:"FOGLIA",     clue:"Lamina verde delle piante" },
  { word:"RADICE",     clue:"Parte sotterranea delle piante" },
  { word:"CUCINA",     clue:"Stanza dove si preparano i cibi" },
  { word:"PRANZO",     clue:"Pasto consumato a mezzogiorno" },
  { word:"TAVOLO",     clue:"Mobile con piano orizzontale" },
  { word:"PAROLA",     clue:"Unità del linguaggio parlato" },
  { word:"COLORE",     clue:"Proprietà visiva degli oggetti" },
  { word:"CINQUE",     clue:"Numero tra quattro e sei" },
  { word:"ESTATE",     clue:"Stagione calda tra primavera e autunno" },
  { word:"LINGUA",     clue:"Organo del gusto e della parola" },
  { word:"BRILLA",     clue:"Risplende come una stella" },
  { word:"AUTUNNO",    clue:"Stagione delle foglie cadenti" },
  { word:"MATTINO",    clue:"Prima parte del giorno" },
  { word:"OCEANO",     clue:"Vastissima distesa di acqua salata" },
  { word:"BAMBINO",    clue:"Essere umano in età infantile" },
  { word:"CANDELA",    clue:"Cilindro di cera con stoppino" },
  { word:"CASCATA",    clue:"Acqua che precipita dall'alto" },
  { word:"LEGGERO",    clue:"Di poco peso, non pesante" },
  { word:"SORRISO",    clue:"Espressione gioiosa del volto" },
  { word:"DIAMANTE",   clue:"Gemma preziosa più dura in natura" },
  { word:"RACCONTO",   clue:"Narrazione breve di una storia" },
  { word:"DOMENICA",   clue:"Settimo giorno della settimana" },
  { word:"PROFUMO",    clue:"Sostanza aromatica fragrante" },
  { word:"GIARDINO",   clue:"Spazio verde curato vicino a una casa" },
  { word:"SILENZIO",   clue:"Assenza totale di rumore" },
  { word:"TRAMONTO",   clue:"Il sole che scende sull'orizzonte" },
  { word:"TEMPORALE",  clue:"Violenta perturbazione atmosferica con lampi" },
  { word:"PAESAGGIO",  clue:"Visione panoramica di un territorio" },
  { word:"CAPPUCCINO", clue:"Bevanda italiana di caffè e latte" },
  { word:"PASSAPORTO", clue:"Documento per viaggiare all'estero" },
  { word:"FOTOGRAFIA", clue:"Immagine catturata dalla luce" },
  { word:"MERAVIGLIA", clue:"Sensazione di grande stupore e ammirazione" },
  { word:"TELESCOPIO", clue:"Strumento per osservare oggetti lontani" },
  { word:"BIBLIOTECA", clue:"Luogo dove sono custoditi i libri" },
  { word:"PRIMAVERA",  clue:"Stagione dei fiori tra inverno ed estate" },
  { word:"MONTAGNA",   clue:"Rilievo geografico molto elevato" },
  { word:"FARFALLA",   clue:"Insetto con ali variopinte" },
  { word:"CRISTALLO",  clue:"Vetro trasparente di alta qualità" },
  { word:"INVERNO",    clue:"Stagione fredda dell'anno" },
  { word:"CIOCCOLATO", clue:"Dolce derivato dal cacao" },
];

const SIZE_CFG: Record<GridSize, { n: number; min: number; max: number }> = {
  small:  { n: 9,  min: 8,  max: 14 },
  medium: { n: 13, min: 18, max: 28 },
  large:  { n: 19, min: 35, max: 55 },
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function canPlace(grid: RawGrid, word: string, row: number, col: number, dir: Direction): boolean {
  const n = grid.length, len = word.length;
  if (dir === "across") {
    if (col < 0 || col + len > n || row < 0 || row >= n) return false;
    if (col > 0 && grid[row][col - 1] !== null) return false;
    if (col + len < n && grid[row][col + len] !== null) return false;
    let cross = 0;
    for (let i = 0; i < len; i++) {
      const ex = grid[row][col + i];
      if (ex !== null) { if (ex !== word[i]) return false; cross++; }
      else {
        if (row > 0 && grid[row - 1][col + i] !== null) return false;
        if (row < n - 1 && grid[row + 1][col + i] !== null) return false;
      }
    }
    return cross > 0;
  } else {
    if (row < 0 || row + len > n || col < 0 || col >= n) return false;
    if (row > 0 && grid[row - 1][col] !== null) return false;
    if (row + len < n && grid[row + len][col] !== null) return false;
    let cross = 0;
    for (let i = 0; i < len; i++) {
      const ex = grid[row + i][col];
      if (ex !== null) { if (ex !== word[i]) return false; cross++; }
      else {
        if (col > 0 && grid[row + i][col - 1] !== null) return false;
        if (col < n - 1 && grid[row + i][col + 1] !== null) return false;
      }
    }
    return cross > 0;
  }
}

function placeRaw(grid: RawGrid, word: string, row: number, col: number, dir: Direction) {
  for (let i = 0; i < word.length; i++)
    dir === "across" ? (grid[row][col + i] = word[i]) : (grid[row + i][col] = word[i]);
}

function buildPuzzle(sizeKey: GridSize): Puzzle {
  const { n, min, max } = SIZE_CFG[sizeKey];
  const bank = WORD_BANK
    .map(e => ({ word: e.word.toUpperCase().replace(/[^A-Z]/g, ""), clue: e.clue }))
    .filter(e => e.word.length >= 3 && e.word.length <= n - 2);

  for (let attempt = 0; attempt < 20; attempt++) {
    const words = shuffle(bank);
    const raw: RawGrid = Array(n).fill(null).map(() => Array(n).fill(null));
    const placed: Array<{ word: string; clue: string; row: number; col: number; dir: Direction }> = [];

    const first = words.find(w => w.word.length >= 4 && w.word.length <= Math.floor(n * 0.65));
    if (!first) continue;
    const sr = Math.floor(n / 2), sc = Math.floor((n - first.word.length) / 2);
    placeRaw(raw, first.word, sr, sc, "across");
    placed.push({ ...first, row: sr, col: sc, dir: "across" });
    const used = new Set([first.word]);

    for (const entry of words) {
      if (used.has(entry.word) || placed.length >= max) continue;
      const options: Array<{ row: number; col: number; dir: Direction; cross: number }> = [];
      for (const d of ["across", "down"] as Direction[]) {
        const rE = d === "across" ? n : n - entry.word.length + 1;
        const cE = d === "across" ? n - entry.word.length + 1 : n;
        for (let r = 0; r < rE; r++) for (let c = 0; c < cE; c++) {
          if (!canPlace(raw, entry.word, r, c, d)) continue;
          let cross = 0;
          for (let i = 0; i < entry.word.length; i++) {
            const rr = d === "across" ? r : r + i;
            const cc = d === "across" ? c + i : c;
            if (raw[rr][cc] !== null) cross++;
          }
          options.push({ row: r, col: c, dir: d, cross });
        }
      }
      if (!options.length) continue;
      options.sort((a, b) => b.cross - a.cross || Math.random() - 0.5);
      const best = options[0];
      placeRaw(raw, entry.word, best.row, best.col, best.dir);
      placed.push({ ...entry, row: best.row, col: best.col, dir: best.dir });
      used.add(entry.word);
    }

    if (placed.length < min) continue;

    // Number cells
    const cellNums: (number | null)[][] = Array(n).fill(null).map(() => Array(n).fill(null));
    const starts = new Map<string, number>();
    let num = 1;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (raw[r][c] === null) continue;
      const aStart = (c === 0 || raw[r][c-1] === null) && c+1 < n && raw[r][c+1] !== null;
      const dStart = (r === 0 || raw[r-1][c] === null) && r+1 < n && raw[r+1][c] !== null;
      if (aStart || dStart) { cellNums[r][c] = num; starts.set(`${r},${c}`, num++); }
    }

    const numbered = placed
      .map(pw => ({ ...pw, number: starts.get(`${pw.row},${pw.col}`) ?? 0, direction: pw.dir }))
      .filter(pw => pw.number > 0);

    const grid: CellData[][] = Array(n).fill(null).map((_, r) =>
      Array(n).fill(null).map((_v, c) => ({
        letter: raw[r][c] ?? "",
        isBlack: raw[r][c] === null,
        number: cellNums[r][c],
      }))
    );

    return {
      grid,
      acrossClues: numbered.filter(w => w.dir === "across").sort((a, b) => a.number - b.number),
      downClues:   numbered.filter(w => w.dir === "down").sort((a, b) => a.number - b.number),
      size: n,
    };
  }
  return buildPuzzle(sizeKey); // retry
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function emptyUserGrid(size: number): UserCell[][] {
  return Array(size).fill(null).map(() =>
    Array(size).fill(null).map(() => ({ input: "", state: "empty" as CellState }))
  );
}

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function CrosswordGame() {
  const [sizeKey, setSizeKey] = useState<GridSize>("medium");
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [userGrid, setUserGrid] = useState<UserCell[][] | null>(null);
  const [loading, setLoading] = useState(false);
  const [selCell, setSelCell] = useState<[number, number] | null>(null);
  const [selDir, setSelDir] = useState<Direction>("across");
  const [activeWord, setActiveWord] = useState<PlacedWord | null>(null);
  const [checked, setChecked] = useState(false);
  const [won, setWon] = useState(false);
  const [timer, setTimer] = useState(0);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hydrated = useRef(false);

  // ── Mobile detection (for sticky letter keyboard) ──
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
  );
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 767px)");
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, []);

  // Scroll the selected cell into the upper 25% of the viewport (mobile only)
  const scrollCellIntoUpperHalf = useCallback((row: number, col: number) => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    requestAnimationFrame(() => {
      const el = inputRefs.current.get(`${row},${col}`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const target = window.innerHeight * 0.22;
      const delta = rect.top - target;
      if (Math.abs(delta) > 8) window.scrollBy({ top: delta, behavior: "smooth" });
    });
  }, []);

  // Timer
  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running]);

  // Restore an in-progress puzzle (local + account cloud), else generate a new one
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = readLocal<CrosswordSaved | null>(CROSSWORD_LS, null);
      const saved = await hydrate<CrosswordSaved | null>(
        CROSSWORD_LS,
        PREF_KEYS.crosswordState,
        local,
        v => !v || !v.puzzle
      );
      if (cancelled) return;
      if (saved?.puzzle && saved.userGrid) {
        setSizeKey(saved.sizeKey);
        setPuzzle(saved.puzzle);
        setUserGrid(saved.userGrid);
        setTimer(saved.timer);
        setChecked(saved.checked);
        setWon(saved.won);
        setScore(saved.score);
        setRunning(false);
      } else {
        newPuzzle();
      }
      hydrated.current = true;
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hydrated.current || !puzzle || !userGrid) return;
    persist<CrosswordSaved>(CROSSWORD_LS, PREF_KEYS.crosswordState, {
      sizeKey, puzzle, userGrid, timer, checked, won, score,
    });
  }, [puzzle, userGrid, sizeKey, timer, checked, won, score]);


  const newPuzzle = useCallback((size?: GridSize) => {
    const s = size ?? sizeKey;
    setLoading(true);
    setChecked(false);
    setWon(false);
    setSelCell(null);
    setActiveWord(null);
    setTimer(0);
    setScore(null);
    setTimeout(() => {
      const p = buildPuzzle(s);
      setPuzzle(p);
      setUserGrid(emptyUserGrid(p.size));
      setLoading(false);
      setRunning(true);
    }, 80);
  }, [sizeKey]);

  // Find the word that starts at a given number and direction
  const findWord = useCallback((puzzle: Puzzle, row: number, col: number, dir: Direction): PlacedWord | null => {
    const clues = dir === "across" ? puzzle.acrossClues : puzzle.downClues;
    return clues.find(w => {
      for (let i = 0; i < w.word.length; i++) {
        const r = dir === "across" ? w.row : w.row + i;
        const c = dir === "across" ? w.col + i : w.col;
        if (r === row && c === col) return true;
      }
      return false;
    }) ?? null;
  }, []);

  // Cells belonging to a word
  const wordCells = useCallback((word: PlacedWord): Set<string> => {
    const s = new Set<string>();
    for (let i = 0; i < word.word.length; i++) {
      const r = word.direction === "across" ? word.row : word.row + i;
      const c = word.direction === "across" ? word.col + i : word.col;
      s.add(`${r},${c}`);
    }
    return s;
  }, []);

  const handleCellClick = (row: number, col: number) => {
    if (!puzzle || !userGrid || puzzle.grid[row][col].isBlack) return;
    if (!running) setRunning(true);

    const isSame = selCell && selCell[0] === row && selCell[1] === col;
    const newDir: Direction = isSame ? (selDir === "across" ? "down" : "across") : selDir;

    const word = findWord(puzzle, row, col, newDir);
    const fallback = findWord(puzzle, row, col, newDir === "across" ? "down" : "across");

    const chosen = word ?? fallback;
    const chosenDir: Direction = word ? newDir : (newDir === "across" ? "down" : "across");

    setSelCell([row, col]);
    setSelDir(chosenDir);
    setActiveWord(chosen);

    setTimeout(() => {
      inputRefs.current.get(`${row},${col}`)?.focus({ preventScroll: true });
      scrollCellIntoUpperHalf(row, col);
    }, 0);
  };

  // ── Shared typing helpers (used by both physical keyboard and mobile pad) ──
  const insertLetter = useCallback((row: number, col: number, ch: string) => {
    if (!puzzle || !userGrid) return;
    if (puzzle.grid[row][col].isBlack) return;
    const key = ch.toUpperCase();
    if (!/^[A-Z]$/.test(key)) return;
    if (!running) setRunning(true);
    setUserGrid(prev => {
      if (!prev) return prev;
      const next = prev.map(r => r.map(c => ({ ...c })));
      next[row][col] = { input: key, state: "empty" };
      return next;
    });
    setChecked(false);
    const dr = selDir === "down" ? 1 : 0, dc = selDir === "across" ? 1 : 0;
    let nr = row + dr, nc = col + dc;
    while (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && puzzle.grid[nr][nc].isBlack) {
      nr += dr; nc += dc;
    }
    if (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && !puzzle.grid[nr][nc].isBlack) {
      setSelCell([nr, nc]);
      setTimeout(() => {
        inputRefs.current.get(`${nr},${nc}`)?.focus({ preventScroll: true });
        scrollCellIntoUpperHalf(nr, nc);
      }, 0);
    }
  }, [puzzle, userGrid, selDir, running, scrollCellIntoUpperHalf]);

  const eraseLetter = useCallback((row: number, col: number) => {
    if (!puzzle || !userGrid) return;
    setUserGrid(prev => {
      if (!prev) return prev;
      const next = prev.map(r => r.map(c => ({ ...c })));
      if (next[row][col].input) {
        next[row][col] = { input: "", state: "empty" };
      } else {
        const dr = selDir === "down" ? -1 : 0, dc = selDir === "across" ? -1 : 0;
        const nr = row + dr, nc = col + dc;
        if (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && !puzzle.grid[nr][nc].isBlack) {
          setSelCell([nr, nc]);
          next[nr][nc] = { input: "", state: "empty" };
          setTimeout(() => {
            inputRefs.current.get(`${nr},${nc}`)?.focus({ preventScroll: true });
            scrollCellIntoUpperHalf(nr, nc);
          }, 0);
        }
      }
      return next;
    });
  }, [puzzle, userGrid, selDir, scrollCellIntoUpperHalf]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    if (!puzzle || !userGrid) return;
    const key = e.key.toUpperCase();

    if (key === "BACKSPACE") {
      e.preventDefault();
      setUserGrid(prev => {
        if (!prev) return prev;
        const next = prev.map(r => r.map(c => ({ ...c })));
        if (next[row][col].input) {
          next[row][col] = { input: "", state: "empty" };
        } else {
          // Move back
          const dr = selDir === "down" ? -1 : 0, dc = selDir === "across" ? -1 : 0;
          const nr = row + dr, nc = col + dc;
          if (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && !puzzle.grid[nr][nc].isBlack) {
            setSelCell([nr, nc]);
            next[nr][nc] = { input: "", state: "empty" };
            setTimeout(() => inputRefs.current.get(`${nr},${nc}`)?.focus(), 0);
          }
        }
        return next;
      });
      return;
    }

    if (key === "ARROWLEFT" || key === "ARROWRIGHT" || key === "ARROWUP" || key === "ARROWDOWN") {
      e.preventDefault();
      const dirs: Record<string, [number, number]> = { ARROWLEFT:[0,-1], ARROWRIGHT:[0,1], ARROWUP:[-1,0], ARROWDOWN:[1,0] };
      const [dr, dc] = dirs[key];
      const nr = row + dr, nc = col + dc;
      if (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && !puzzle.grid[nr][nc].isBlack) {
        const newDir: Direction = dr !== 0 ? "down" : "across";
        setSelDir(newDir);
        setSelCell([nr, nc]);
        setActiveWord(findWord(puzzle, nr, nc, newDir));
        setTimeout(() => inputRefs.current.get(`${nr},${nc}`)?.focus(), 0);
      }
      return;
    }

    if (key === "TAB") {
      e.preventDefault();
      // Jump to next word
      const allWords = [...puzzle.acrossClues, ...puzzle.downClues].sort((a, b) => a.number - b.number || a.direction.localeCompare(b.direction));
      const idx = allWords.findIndex(w => w === activeWord);
      const next = allWords[(idx + (e.shiftKey ? -1 + allWords.length : 1)) % allWords.length];
      setActiveWord(next);
      setSelDir(next.direction);
      setSelCell([next.row, next.col]);
      setTimeout(() => inputRefs.current.get(`${next.row},${next.col}`)?.focus(), 0);
      return;
    }

    if (/^[A-Z]$/.test(key)) {
      e.preventDefault();
      setUserGrid(prev => {
        if (!prev) return prev;
        const next = prev.map(r => r.map(c => ({ ...c })));
        next[row][col] = { input: key, state: "empty" };
        return next;
      });
      setChecked(false);

      // Advance cursor
      const dr = selDir === "down" ? 1 : 0, dc = selDir === "across" ? 1 : 0;
      let nr = row + dr, nc = col + dc;
      while (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && puzzle.grid[nr][nc].isBlack) {
        nr += dr; nc += dc;
      }
      if (nr >= 0 && nr < puzzle.size && nc >= 0 && nc < puzzle.size && !puzzle.grid[nr][nc].isBlack) {
        setSelCell([nr, nc]);
        setTimeout(() => inputRefs.current.get(`${nr},${nc}`)?.focus(), 0);
      }
    }
  };

  const checkAnswers = () => {
    if (!puzzle || !userGrid) return;
    let correct = 0, total = 0;
    const next = userGrid.map((row, r) => row.map((cell, c) => {
      if (puzzle.grid[r][c].isBlack || cell.state === "revealed") return cell;
      if (!cell.input) return { ...cell, state: "empty" as CellState };
      total++;
      if (cell.input === puzzle.grid[r][c].letter) { correct++; return { ...cell, state: "correct" as CellState }; }
      return { ...cell, state: "wrong" as CellState };
    }));
    setUserGrid(next);
    setChecked(true);
    setScore({ correct, total });
    if (correct === total && total > 0) {
      setWon(true);
      setRunning(false);
    }
  };

  const revealAll = () => {
    if (!puzzle) return;
    setUserGrid(puzzle.grid.map(row =>
      row.map(cell => cell.isBlack ? { input: "", state: "empty" as CellState } : { input: cell.letter, state: "revealed" as CellState })
    ));
    setRunning(false);
    setChecked(true);
  };

  const revealWord = () => {
    if (!puzzle || !userGrid || !activeWord) return;
    const next = userGrid.map(r => r.map(c => ({ ...c })));
    for (let i = 0; i < activeWord.word.length; i++) {
      const r = activeWord.direction === "across" ? activeWord.row : activeWord.row + i;
      const c = activeWord.direction === "across" ? activeWord.col + i : activeWord.col;
      next[r][c] = { input: puzzle.grid[r][c].letter, state: "revealed" };
    }
    setUserGrid(next);
  };

  const resetGrid = () => {
    if (!puzzle) return;
    setUserGrid(emptyUserGrid(puzzle.size));
    setChecked(false);
    setWon(false);
    setTimer(0);
    setRunning(true);
    setScore(null);
  };

  // Highlight cells
  const activeCells = activeWord ? wordCells(activeWord) : new Set<string>();

  const getCellStyle = (r: number, c: number): React.CSSProperties => {
    if (!puzzle || !userGrid) return {};
    const cell = puzzle.grid[r][c];
    const user = userGrid[r][c];
    const key = `${r},${c}`;
    const isSel = selCell && selCell[0] === r && selCell[1] === c;
    const isActive = activeCells.has(key);

    if (cell.isBlack) return { background: "#0a0a0a", border: "1px solid #1a1a1a" };

    let bg = "#e8e8e8";
    let color = "#111";
    let border = "1px solid #bbb";

    if (user.state === "correct") { bg = "#2ecc71"; color = "#fff"; }
    else if (user.state === "wrong") { bg = "#e74c3c"; color = "#fff"; }
    else if (user.state === "revealed") { bg = "#f39c12"; color = "#111"; }
    else if (isSel) { bg = "#4a90d9"; color = "#fff"; border = "2px solid #2b6cb0"; }
    else if (isActive) { bg = "#c8d8e8"; color = "#111"; border = "1px solid #8ab"; }

    return { background: bg, color, border, cursor: "text" };
  };

  const SZ_LABEL: Record<GridSize, string> = { small: "Piccolo (9×9)", medium: "Medio (13×13)", large: "Grande (19×19)" };
  const cellPx = puzzle ? Math.min(Math.floor(460 / puzzle.size), 48) : 36;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Source+Serif+4:opsz,wght@8..60,300;8..60,400;8..60,600&display=swap');

        .cw-root {
          font-family: 'Source Serif 4', Georgia, serif;
          color: hsl(var(--foreground));
          padding: 8px 0 16px;
        }

        .cw-header {
          text-align: center;
          margin-bottom: 16px;
          border-bottom: 3px double hsl(var(--border));
          padding-bottom: 12px;
        }
        .cw-masthead {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(22px, 4vw, 36px);
          font-weight: 900;
          letter-spacing: 4px;
          color: hsl(var(--foreground));
          text-transform: uppercase;
          line-height: 1;
        }
        .cw-subhead {
          font-family: 'Playfair Display', serif;
          font-size: 12px;
          letter-spacing: 3px;
          color: hsl(var(--muted-foreground));
          margin-top: 4px;
          text-transform: uppercase;
          font-style: italic;
        }

        .cw-controls {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          margin-bottom: 16px;
          align-items: center;
        }

        .cw-select {
          font-family: 'Playfair Display', serif;
          font-size: 12px;
          padding: 6px 12px;
          border: 1.5px solid hsl(var(--border));
          background: hsl(var(--card));
          color: hsl(var(--foreground));
          cursor: pointer;
          letter-spacing: 0.5px;
          appearance: none;
          border-radius: 4px;
          min-width: 140px;
        }

        .cw-btn {
          font-family: 'Playfair Display', serif;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
          padding: 6px 14px;
          border: 1.5px solid hsl(var(--primary));
          background: hsl(var(--primary));
          color: hsl(var(--primary-foreground));
          cursor: pointer;
          transition: all .15s;
          white-space: nowrap;
          border-radius: 4px;
        }
        .cw-btn:hover { opacity: 0.85; }
        .cw-btn.outline { background: transparent; color: hsl(var(--primary)); }
        .cw-btn.outline:hover { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); }
        .cw-btn.danger { border-color: hsl(var(--destructive)); background: transparent; color: hsl(var(--destructive)); }
        .cw-btn.danger:hover { background: hsl(var(--destructive)); color: #fff; }
        .cw-btn.gold { border-color: #7a6020; background: #7a6020; color: #fff8e0; }
        .cw-btn.gold:hover { background: #5a4010; }

        .cw-main {
          display: flex;
          gap: 24px;
          justify-content: center;
          align-items: flex-start;
          flex-wrap: wrap;
          max-width: 1100px;
          margin: 0 auto;
        }

        .cw-board-wrap {
          flex: 0 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .cw-grid {
          border: 2px solid hsl(var(--border));
          box-shadow: 4px 4px 0 rgba(0,0,0,0.15);
          display: inline-block;
          line-height: 0;
        }

        .cw-row { display: flex; }

        /* Mobile sticky letter keyboard */
        .cw-mobile-pad {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 60;
          padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
          background: hsl(var(--background) / 0.96);
          backdrop-filter: blur(10px);
          border-top: 1px solid hsl(var(--border));
          display: flex;
          flex-direction: column;
          gap: 5px;
          user-select: none;
          -webkit-user-select: none;
          touch-action: manipulation;
        }
        .cw-pad-row {
          display: flex;
          gap: 4px;
          justify-content: center;
        }
        .cw-pad-key {
          flex: 1 1 0;
          min-width: 0;
          height: 42px;
          border-radius: 8px;
          border: 1px solid hsl(var(--border));
          background: hsl(var(--card));
          color: hsl(var(--foreground));
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: 18px;
          text-transform: uppercase;
          cursor: pointer;
          padding: 0;
          box-shadow: 0 1px 0 rgba(0,0,0,0.15);
        }
        .cw-pad-key:active { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); transform: translateY(1px); }
        .cw-pad-key--wide { flex: 1.5 1 0; }
        @media (max-width: 767px) {
          .cw-main { padding-bottom: 190px; }
        }


        .cw-cell {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          outline: none;
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          text-transform: uppercase;
          transition: background 0.08s;
          caret-color: transparent;
          user-select: none;
        }
        .cw-cell:focus { outline: none; }

        .cw-num {
          position: absolute;
          top: 1px;
          left: 2px;
          font-size: 9px;
          font-weight: 400;
          font-family: 'Source Serif 4', serif;
          color: inherit;
          opacity: 0.7;
          line-height: 1;
          pointer-events: none;
        }

        .cw-clues {
          flex: 1 1 280px;
          max-width: 340px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .cw-clue-section {
          border: 1.5px solid hsl(var(--border));
          background: hsl(var(--card));
          border-radius: 4px;
          overflow: hidden;
        }
        .cw-clue-header {
          background: hsl(var(--primary));
          color: hsl(var(--primary-foreground));
          font-family: 'Playfair Display', serif;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 3px;
          text-transform: uppercase;
          padding: 6px 12px;
        }
        .cw-clue-list { padding: 4px 0; max-height: 220px; overflow-y: auto; }
        .cw-clue-item {
          display: flex;
          gap: 8px;
          padding: 5px 10px;
          cursor: pointer;
          transition: background 0.1s;
          font-size: 12px;
          line-height: 1.45;
          border-bottom: 1px solid hsl(var(--border));
          color: hsl(var(--foreground));
        }
        .cw-clue-item:hover { background: hsl(var(--secondary)); }
        .cw-clue-item.active { background: hsl(var(--accent)); font-weight: 600; }
        .cw-clue-num {
          font-family: 'Playfair Display', serif;
          font-weight: 700;
          font-size: 11px;
          color: hsl(var(--muted-foreground));
          min-width: 22px;
          padding-top: 1px;
        }

        .cw-timer {
          font-family: 'Playfair Display', serif;
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 3px;
          color: hsl(var(--foreground));
          border: 1.5px solid hsl(var(--border));
          padding: 4px 12px;
          background: hsl(var(--card));
          min-width: 90px;
          text-align: center;
          border-radius: 4px;
        }

        .cw-info-bar {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
          justify-content: center;
          margin-bottom: 12px;
        }

        .cw-badge {
          font-family: 'Playfair Display', serif;
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
          border: 1px solid hsl(var(--border));
          padding: 3px 8px;
          color: hsl(var(--muted-foreground));
          background: hsl(var(--card));
          border-radius: 4px;
        }

        .cw-score {
          text-align: center;
          padding: 6px 14px;
          border: 1.5px solid hsl(var(--border));
          background: hsl(var(--card));
          font-family: 'Playfair Display', serif;
          color: hsl(var(--foreground));
          border-radius: 4px;
        }

        .cw-won-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          backdrop-filter: blur(4px);
        }
        .cw-won-box {
          background: hsl(var(--card));
          border: 2px solid hsl(var(--primary));
          padding: 32px 40px;
          text-align: center;
          box-shadow: 0 8px 32px rgba(0,0,0,0.4);
          max-width: 380px;
          border-radius: 8px;
          color: hsl(var(--foreground));
        }

        .loading-spinner {
          display: inline-block;
          width: 32px; height: 32px;
          border: 3px solid hsl(var(--border));
          border-top-color: hsl(var(--primary));
          border-radius: 50%;
          animation: cwspin 0.7s linear infinite;
        }
        @keyframes cwspin { to { transform: rotate(360deg); } }

        .cw-divider {
          border: none;
          border-top: 1px solid hsl(var(--border));
          margin: 8px 0;
        }
      `}</style>

      <div className="cw-root">
        {/* ── Won overlay ── */}
        {won && (
          <div className="cw-won-overlay" onClick={() => setWon(false)}>
            <div className="cw-won-box" onClick={e => e.stopPropagation()}>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:"48px", marginBottom:"8px" }}>✦</div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:"28px", fontWeight:900, letterSpacing:"2px", marginBottom:"8px" }}>COMPLIMENTI!</div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", fontSize:"16px", color:"hsl(var(--muted-foreground))", marginBottom:"20px" }}>
                Cruciverba completato in {fmtTime(timer)}
              </div>
              <hr className="cw-divider" />
              <div style={{ marginTop:"16px", display:"flex", gap:"12px", justifyContent:"center" }}>
                <button className="cw-btn" onClick={() => { setWon(false); newPuzzle(); }}>Nuova Partita</button>
                <button className="cw-btn outline" onClick={() => setWon(false)}>Chiudi</button>
              </div>
            </div>
          </div>
        )}

        {/* ── Header ── */}
        <div className="cw-header">
          <div className="cw-masthead">✦ Cruciverba ✦</div>
          <div className="cw-subhead">Gioco di parole italiano — La Repubblica delle Lettere</div>
        </div>

        {/* ── Controls ── */}
        <div className="cw-controls">
          <div style={{ display: "flex", gap: "6px", width: "100%" }}>
            {(["small", "medium", "large"] as GridSize[]).map(k => (
              <button
                key={k}
                className={`cw-btn ${sizeKey === k ? "" : "outline"}`}
                style={{ flex: 1 }}
                onClick={() => { setSizeKey(k); newPuzzle(k); }}
              >
                {SZ_LABEL[k]}
              </button>
            ))}
          </div>
          <button className="cw-btn" onClick={() => newPuzzle()}>↺ Nuovo Cruciverba</button>
          <button className="cw-btn outline" onClick={checkAnswers} disabled={!puzzle}>✓ Controlla</button>
          <button className="cw-btn outline" onClick={revealWord} disabled={!activeWord}>⬦ Rivela Parola</button>
          <button className="cw-btn danger" onClick={revealAll} disabled={!puzzle}>◈ Rivela Tutto</button>
          <button className="cw-btn outline" onClick={resetGrid} disabled={!puzzle}>⊘ Ricomincia</button>
        </div>

        {/* ── Info bar ── */}
        <div className="cw-info-bar">
          <div className="cw-timer">{fmtTime(timer)}</div>
          {puzzle && <div className="cw-badge">{SZ_LABEL[sizeKey]}</div>}
          {puzzle && <div className="cw-badge">{puzzle.acrossClues.length + puzzle.downClues.length} definizioni</div>}
          {score && (
            <div className="cw-score">
              <span style={{ fontWeight:700 }}>{score.correct}</span>/{score.total} corrette
              {" "}({Math.round(score.correct / score.total * 100)}%)
            </div>
          )}
          {activeWord && (
            <div style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", fontSize:"12px", color:"hsl(var(--muted-foreground))", maxWidth:"300px", textAlign:"center", border:"1px solid hsl(var(--border))", padding:"4px 10px", background:"hsl(var(--card))", borderRadius:"4px" }}>
              <strong>{activeWord.number}{activeWord.direction === "across" ? "→" : "↓"}</strong>: {activeWord.clue}
            </div>
          )}
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div style={{ textAlign:"center", padding:"60px", display:"flex", flexDirection:"column", alignItems:"center", gap:"16px" }}>
            <div className="loading-spinner" />
            <div style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", color:"hsl(var(--muted-foreground))" }}>Generazione cruciverba…</div>
          </div>
        )}

        {/* ── Main ── */}
        {!loading && puzzle && userGrid && (
          <div className="cw-main">
            {/* ── Grid ── */}
            <div className="cw-board-wrap">
              <div className="cw-grid" style={{ position: "relative" }}>
                {puzzle.grid.map((row, r) => (
                  <div key={r} className="cw-row">
                    {row.map((cell, c) => (
                      <div
                        key={c}
                        style={{
                          position: "relative",
                          width: `${cellPx}px`,
                          height: `${cellPx}px`,
                          ...getCellStyle(r, c),
                        }}
                        onClick={() => handleCellClick(r, c)}
                      >
                        {/* Cell number */}
                        {cell.number !== null && !cell.isBlack && (
                          <span style={{
                            position: "absolute",
                            top: "1px",
                            left: "2px",
                            fontSize: `${Math.max(7, Math.floor(cellPx * 0.21))}px`,
                            fontFamily: "'Source Serif 4', serif",
                            fontWeight: 400,
                            lineHeight: 1,
                            pointerEvents: "none",
                            zIndex: 2,
                            opacity: 0.7,
                          }}>
                            {cell.number}
                          </span>
                        )}
                        {/* Input */}
                        {!cell.isBlack && (
                          <input
                            ref={el => { if (el) inputRefs.current.set(`${r},${c}`, el); else inputRefs.current.delete(`${r},${c}`); }}
                            type="text"
                            inputMode={isMobile ? "none" : "text"}
                            readOnly={isMobile}
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="characters"
                            spellCheck={false}
                            maxLength={2}
                            value={userGrid[r][c].input}
                            onClick={e => { e.stopPropagation(); handleCellClick(r, c); }}
                            onKeyDown={e => handleKeyDown(e, r, c)}
                            onChange={e => {
                              const raw = e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase();
                              const ch = raw.slice(-1);
                              if (!ch) return;
                              insertLetter(r, c, ch);
                            }}
                            style={{
                              position: "absolute",
                              inset: 0,
                              width: "100%",
                              height: "100%",
                              border: "none",
                              outline: "none",
                              background: "transparent",
                              textAlign: "center",
                              fontFamily: "'Playfair Display', serif",
                              fontWeight: 700,
                              fontSize: `${Math.floor(cellPx * 0.48)}px`,
                              textTransform: "uppercase",
                              color: "inherit",
                              cursor: "text",
                              caretColor: "transparent",
                              paddingTop: `${Math.floor(cellPx * 0.15)}px`,
                              zIndex: 1,
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", fontSize:"11px", color:"hsl(var(--muted-foreground))", textAlign:"center" }}>
                Clicca due volte per cambiare direzione · Tab per parola successiva
              </div>
            </div>

            {/* ── Clues ── */}
            <div className="cw-clues">
              <div className="cw-clue-section">
                <div className="cw-clue-header">→ Orizzontali</div>
                <div className="cw-clue-list">
                  {puzzle.acrossClues.map(w => (
                    <div key={`a-${w.number}`}
                      className={`cw-clue-item${activeWord === w ? " active" : ""}`}
                      onClick={() => {
                        setActiveWord(w); setSelDir("across");
                        setSelCell([w.row, w.col]);
                        setTimeout(() => inputRefs.current.get(`${w.row},${w.col}`)?.focus(), 0);
                      }}>
                      <span className="cw-clue-num">{w.number}.</span>
                      <span>{w.clue}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cw-clue-section">
                <div className="cw-clue-header">↓ Verticali</div>
                <div className="cw-clue-list">
                  {puzzle.downClues.map(w => (
                    <div key={`d-${w.number}`}
                      className={`cw-clue-item${activeWord === w ? " active" : ""}`}
                      onClick={() => {
                        setActiveWord(w); setSelDir("down");
                        setSelCell([w.row, w.col]);
                        setTimeout(() => inputRefs.current.get(`${w.row},${w.col}`)?.focus(), 0);
                      }}>
                      <span className="cw-clue-num">{w.number}.</span>
                      <span>{w.clue}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Sticky mobile letter keyboard ── */}
      {isMobile && puzzle && userGrid && selCell && (
        <div className="cw-mobile-pad" role="group" aria-label="Tastiera lettere">
          {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row, ri) => (
            <div key={ri} className="cw-pad-row">
              {ri === 2 && (
                <button
                  type="button"
                  className="cw-pad-key cw-pad-key--wide"
                  onPointerDown={e => { e.preventDefault(); if (selCell) eraseLetter(selCell[0], selCell[1]); }}
                  aria-label="Cancella"
                >⌫</button>
              )}
              {row.split("").map(k => (
                <button
                  key={k}
                  type="button"
                  className="cw-pad-key"
                  onPointerDown={e => { e.preventDefault(); if (selCell) insertLetter(selCell[0], selCell[1], k); }}
                >{k}</button>
              ))}
              {ri === 2 && <span className="cw-pad-key--wide" style={{ visibility: "hidden" }} />}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
