import { useState, useEffect, useCallback, useRef } from "react";
import { PREF_KEYS, hydrate, persist, readLocal } from "@/lib/userPreferences";

const SUDOKU_LS = "sudokuSavedGame";
type SavedCell = { value: string; given: boolean; notes: string[]; error: boolean; revealed: boolean };
type SudokuSaved = {
  size: SudokuSize;
  diff: SudokuDifficulty;
  solution: string[][];
  board: SavedCell[][];
  timer: number;
  mistakes: number;
  hintsLeft: number;
  won: boolean;
};


// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
export type SudokuSize       = "small" | "medium" | "large";
export type SudokuDifficulty = "facile" | "normale" | "difficile";

interface SizeConfig {
  n: number;          // grid size (4, 9, 16)
  box: number;        // box size (2, 3, 4)
  symbols: string[];  // "1"-"4", "1"-"9", "1"-"9"+"A"-"G"
  givens: Record<SudokuDifficulty, number>; // number of givens
}

interface Cell {
  value: string;      // "" | "1"..."9" | "A"..."G"
  given: boolean;     // cannot be edited
  notes: Set<string>; // pencil marks
  error: boolean;     // conflict highlight
  revealed: boolean;  // shown by hint
}

type Board = Cell[][];

// ─────────────────────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────────────────────
const SIZE_CFG: Record<SudokuSize, SizeConfig> = {
  small: {
    n: 4, box: 2,
    symbols: ["1","2","3","4"],
    givens: { facile: 12, normale: 10, difficile: 8 },
  },
  medium: {
    n: 9, box: 3,
    symbols: ["1","2","3","4","5","6","7","8","9"],
    givens: { facile: 45, normale: 35, difficile: 26 },
  },
  large: {
    n: 16, box: 4,
    symbols: ["1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G"],
    givens: { facile: 160, normale: 128, difficile: 96 },
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Sudoku Engine (Generator + Validator)
// ─────────────────────────────────────────────────────────────────────────────
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValidPlacement(grid: string[][], n: number, box: number, row: number, col: number, val: string): boolean {
  for (let i = 0; i < n; i++) {
    if (grid[row][i] === val) return false;
    if (grid[i][col] === val) return false;
  }
  const br = Math.floor(row / box) * box;
  const bc = Math.floor(col / box) * box;
  for (let r = br; r < br + box; r++)
    for (let c = bc; c < bc + box; c++)
      if (grid[r][c] === val) return false;
  return true;
}

function solveSudoku(grid: string[][], n: number, box: number, symbols: string[]): boolean {
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (grid[row][col] === "") {
        const shuffled = shuffle(symbols);
        for (const val of shuffled) {
          if (isValidPlacement(grid, n, box, row, col, val)) {
            grid[row][col] = val;
            if (solveSudoku(grid, n, box, symbols)) return true;
            grid[row][col] = "";
          }
        }
        return false;
      }
    }
  }
  return true;
}

// Count solutions (up to 2 for unique-puzzle check)
function countSolutions(grid: string[][], n: number, box: number, symbols: string[], limit = 2): number {
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (grid[row][col] === "") {
        let count = 0;
        for (const val of symbols) {
          if (isValidPlacement(grid, n, box, row, col, val)) {
            grid[row][col] = val;
            count += countSolutions(grid, n, box, symbols, limit - count);
            grid[row][col] = "";
            if (count >= limit) return count;
          }
        }
        return count;
      }
    }
  }
  return 1;
}

function generatePuzzle(size: SudokuSize, difficulty: SudokuDifficulty): { solution: string[][]; puzzle: string[][] } {
  const { n, box, symbols, givens } = SIZE_CFG[size];

  // 1. Generate complete solution
  const solution: string[][] = Array(n).fill(null).map(() => Array(n).fill(""));
  solveSudoku(solution, n, box, symbols);

  // 2. Remove cells to create puzzle
  const puzzle = solution.map(r => [...r]);
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => i));
  const targetGivens = givens[difficulty];
  let removed = 0;

  for (const idx of cells) {
    if (n * n - removed <= targetGivens) break;
    const row = Math.floor(idx / n);
    const col = idx % n;
    const backup = puzzle[row][col];
    puzzle[row][col] = "";

    // For large grid, skip uniqueness check (too slow) — use heuristic
    if (n <= 9) {
      const test = puzzle.map(r => [...r]);
      if (countSolutions(test, n, box, symbols) !== 1) {
        puzzle[row][col] = backup;
        continue;
      }
    }
    removed++;
  }

  return { solution, puzzle };
}

// ─────────────────────────────────────────────────────────────────────────────
// Board helpers
// ─────────────────────────────────────────────────────────────────────────────
function makeBoard(puzzle: string[][]): Board {
  return puzzle.map(row =>
    row.map(val => ({
      value: val,
      given: val !== "",
      notes: new Set<string>(),
      error: false,
      revealed: false,
    }))
  );
}

function computeErrors(board: Board, n: number, box: number): Board {
  const next = board.map(r => r.map(c => ({ ...c, notes: new Set(c.notes), error: false })));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = next[r][c].value;
      if (!v) continue;
      // row
      for (let i = 0; i < n; i++) {
        if (i !== c && next[r][i].value === v) { next[r][c].error = true; next[r][i].error = true; }
      }
      // col
      for (let i = 0; i < n; i++) {
        if (i !== r && next[i][c].value === v) { next[r][c].error = true; next[i][c].error = true; }
      }
      // box
      const br = Math.floor(r / box) * box, bc = Math.floor(c / box) * box;
      for (let dr = 0; dr < box; dr++) for (let dc = 0; dc < box; dc++) {
        const nr = br + dr, nc = bc + dc;
        if ((nr !== r || nc !== c) && next[nr][nc].value === v) { next[r][c].error = true; next[nr][nc].error = true; }
      }
    }
  }
  return next;
}

function isSolved(board: Board, solution: string[][], n: number): boolean {
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (board[r][c].value !== solution[r][c]) return false;
  return true;
}

function fmtTime(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  return `${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CSS helpers
// ─────────────────────────────────────────────────────────────────────────────
const CELL_SIZE: Record<SudokuSize, number> = { small: 80, medium: 54, large: 34 };
const NUM_FONT:  Record<SudokuSize, number> = { small: 32, medium: 22, large: 14 };
const NOTE_FONT: Record<SudokuSize, number> = { small: 10, medium:  7, large:  5 };

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function SudokuGame() {
  const [size, setSize]           = useState<SudokuSize>("medium");
  const [diff, setDiff]           = useState<SudokuDifficulty>("normale");
  const [board, setBoard]         = useState<Board | null>(null);
  const [solution, setSolution]   = useState<string[][] | null>(null);
  const [selected, setSelected]   = useState<[number,number] | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [won, setWon]             = useState(false);
  const [timer, setTimer]         = useState(0);
  const [running, setRunning]     = useState(false);
  const [mistakes, setMistakes]   = useState(0);
  const [autoCheck, setAutoCheck] = useState(true);
  const [hintsLeft, setHintsLeft] = useState(3);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hydrated = useRef(false);

  const cfg = SIZE_CFG[size];

  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running]);

  // ── Restore an in-progress game (local + account cloud) ───────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = readLocal<SudokuSaved | null>(SUDOKU_LS, null);
      const saved = await hydrate<SudokuSaved | null>(
        SUDOKU_LS,
        PREF_KEYS.sudokuState,
        local,
        v => !v || !v.board
      );
      if (cancelled) return;
      if (saved?.board && saved.solution) {
        setSize(saved.size);
        setDiff(saved.diff);
        setSolution(saved.solution);
        setBoard(saved.board.map(row => row.map(c => ({ ...c, notes: new Set(c.notes) }))));
        setTimer(saved.timer);
        setMistakes(saved.mistakes);
        setHintsLeft(saved.hintsLeft);
        setWon(saved.won);
        setRunning(false);
      } else {
        newGame();
      }
      hydrated.current = true;
    })();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hydrated.current || !board || !solution) return;
    persist<SudokuSaved>(SUDOKU_LS, PREF_KEYS.sudokuState, {
      size, diff, solution, timer, mistakes, hintsLeft, won,
      board: board.map(row => row.map(c => ({ ...c, notes: Array.from(c.notes) }))),
    });
  }, [board, solution, size, diff, timer, mistakes, hintsLeft, won]);


  const newGame = useCallback((s?: SudokuSize, d?: SudokuDifficulty) => {
    const sz = s ?? size;
    const di = d ?? diff;
    setLoading(true);
    setWon(false);
    setSelected(null);
    setNotesMode(false);
    setTimer(0);
    setMistakes(0);
    setHintsLeft(3);
    setRunning(false);
    setTimeout(() => {
      const { solution: sol, puzzle } = generatePuzzle(sz, di);
      const b = makeBoard(puzzle);
      setSolution(sol);
      setBoard(autoCheck ? computeErrors(b, SIZE_CFG[sz].n, SIZE_CFG[sz].box) : b);
      setLoading(false);
      setRunning(true);
    }, 60);
  }, [size, diff, autoCheck]);

  const handleCellClick = (r: number, c: number) => {
    if (board && !board[r][c].given && !running) setRunning(true);
    setSelected([r, c]);
    // On mobile, scroll the selected cell into the upper half so the sticky
    // numpad at the bottom doesn't cover it.
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-sdk-cell="${r}-${c}"]`);
        if (el) {
          const rect = el.getBoundingClientRect();
          const targetY = window.innerHeight * 0.25;
          window.scrollBy({ top: rect.top - targetY, behavior: "smooth" });
        }
      });
    }
  };

  const handleInput = useCallback((val: string) => {
    if (!board || !solution || !selected) return;
    const [r, c] = selected;
    if (board[r][c].given) return;

    const next = board.map(row => row.map(cell => ({ ...cell, notes: new Set(cell.notes) })));

    if (notesMode && val !== "") {
      const notes = next[r][c].notes;
      notes.has(val) ? notes.delete(val) : notes.add(val);
      setBoard(next);
      return;
    }

    // Clear notes on input
    next[r][c].notes = new Set();
    next[r][c].value = next[r][c].value === val ? "" : val;
    next[r][c].revealed = false;

    if (autoCheck) {
      const checked = computeErrors(next, cfg.n, cfg.box);
      if (val && checked[r][c].error) setMistakes(m => m + 1);
      setBoard(checked);
      if (isSolved(checked, solution, cfg.n)) { setWon(true); setRunning(false); }
    } else {
      setBoard(next);
      if (isSolved(next, solution, cfg.n)) { setWon(true); setRunning(false); }
    }
  }, [board, solution, selected, notesMode, autoCheck, cfg]);

  // Keyboard handler
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!board || !selected) return;
      const [r, c] = selected;
      const k = e.key.toUpperCase();
      const { symbols } = cfg;

      if (symbols.includes(k)) { e.preventDefault(); handleInput(k); return; }
      if (k === "BACKSPACE" || k === "DELETE") { e.preventDefault(); handleInput(""); return; }
      if (k === "N") { setNotesMode(m => !m); return; }

      const moves: Record<string, [number,number]> = {
        ARROWUP: [-1,0], ARROWDOWN: [1,0], ARROWLEFT: [0,-1], ARROWRIGHT: [0,1],
        W: [-1,0], S: [1,0], A: [0,-1], D: [0,1],
      };
      if (moves[k]) {
        e.preventDefault();
        const [dr, dc] = moves[k];
        const nr = Math.max(0, Math.min(cfg.n - 1, r + dr));
        const nc = Math.max(0, Math.min(cfg.n - 1, c + dc));
        setSelected([nr, nc]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [board, selected, cfg, handleInput]);

  const giveHint = () => {
    if (!board || !solution || hintsLeft <= 0) return;
    // Find a random empty or wrong cell
    const candidates: [number,number][] = [];
    for (let r = 0; r < cfg.n; r++)
      for (let c = 0; c < cfg.n; c++)
        if (!board[r][c].given && board[r][c].value !== solution[r][c]) candidates.push([r, c]);
    if (!candidates.length) return;
    const [r, c] = candidates[Math.floor(Math.random() * candidates.length)];
    const next = board.map(row => row.map(cell => ({ ...cell, notes: new Set(cell.notes) })));
    next[r][c] = { value: solution[r][c], given: false, notes: new Set(), error: false, revealed: true };
    const final = autoCheck ? computeErrors(next, cfg.n, cfg.box) : next;
    setBoard(final);
    setHintsLeft(h => h - 1);
    setSelected([r, c]);
    if (isSolved(final, solution, cfg.n)) { setWon(true); setRunning(false); }
  };

  const checkBoard = () => {
    if (!board) return;
    setBoard(computeErrors(board, cfg.n, cfg.box));
  };

  const resetBoard = () => {
    if (!board) return;
    const fresh = board.map(row => row.map(cell => ({
      ...cell,
      value: cell.given ? cell.value : "",
      notes: new Set<string>(),
      error: false,
      revealed: false,
    })));
    setBoard(fresh);
    setTimer(0);
    setMistakes(0);
    setRunning(true);
    setWon(false);
  };

  const revealAll = () => {
    if (!board || !solution) return;
    const full = board.map((row, r) => row.map((cell, c) => ({
      ...cell,
      value: solution[r][c],
      notes: new Set<string>(),
      error: false,
      revealed: !cell.given,
    })));
    setBoard(full);
    setRunning(false);
  };

  // Highlight logic
  const selVal = selected && board ? board[selected[0]][selected[1]].value : "";

  const getCellBg = (r: number, c: number): string => {
    if (!board) return "var(--cell)";
    const cell = board[r][c];
    if (cell.error && cell.value) return "var(--cell-error)";
    if (cell.revealed) return "var(--cell-hint)";
    if (!selected) return cell.given ? "var(--cell-given)" : "var(--cell)";
    const [sr, sc] = selected;
    if (r === sr && c === sc) return "var(--cell-sel)";
    // Same box
    const boxR = Math.floor(r / cfg.box) * cfg.box, boxC = Math.floor(c / cfg.box) * cfg.box;
    const selBoxR = Math.floor(sr / cfg.box) * cfg.box, selBoxC = Math.floor(sc / cfg.box) * cfg.box;
    const sameBox = boxR === selBoxR && boxC === selBoxC;
    const sameRow = r === sr, sameCol = c === sc;
    if (selVal && cell.value === selVal && !cell.error) return "var(--cell-match)";
    if (sameRow || sameCol || sameBox) return cell.given ? "var(--cell-related-given)" : "var(--cell-related)";
    return cell.given ? "var(--cell-given)" : "var(--cell)";
  };

  const cellSz  = CELL_SIZE[size];
  const numFont = NUM_FONT[size];
  const noteFont = NOTE_FONT[size];

  const DIFF_LABEL: Record<SudokuDifficulty, string> = { facile: "FACILE", normale: "NORMALE", difficile: "DIFFICILE" };
  const SIZE_LABEL: Record<SudokuSize, string> = { small: "4×4", medium: "9×9", large: "16×16" };

  const completedCount = board
    ? board.flat().filter(c => c.value !== "").length
    : 0;
  const totalCells = cfg.n * cfg.n;
  const progress = Math.round((completedCount / totalCells) * 100);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&display=swap');

        :root {
          --bg:                #0b0f14;
          --panel:             #111820;
          --border:            #1e2d3d;
          --border-box:        #2e4a62;
          --cell:              #131c26;
          --cell-given:        #0d1820;
          --cell-sel:          #1a3a5c;
          --cell-related:      #111e2c;
          --cell-related-given:#0f1a27;
          --cell-match:        #0e3020;
          --cell-error:        #2c0f0f;
          --cell-hint:         #1a2a10;
          --txt-given:         #e8f4ff;
          --txt-user:          #f59e0b;
          --txt-hint:          #6ee7a0;
          --txt-error:         #f87171;
          --txt-notes:         #4a7fa0;
          --accent:            #f59e0b;
          --accent2:           #38bdf8;
          --muted:             #3a5068;
          --success:           #22c55e;
          --danger:            #ef4444;
        }

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .sdk-root {
          min-height: 100vh;
          background: var(--bg);
          background-image:
            radial-gradient(ellipse at 15% 20%, rgba(56,189,248,0.04) 0%, transparent 50%),
            radial-gradient(ellipse at 85% 80%, rgba(245,158,11,0.05) 0%, transparent 50%);
          color: #c8d8e8;
          font-family: 'Share Tech Mono', 'Courier New', monospace;
          padding: 20px 16px 48px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
        }

        /* ── Header ── */
        .sdk-header {
          text-align: center;
          margin-bottom: 24px;
          width: 100%;
        }
        .sdk-title {
          font-family: 'Orbitron', sans-serif;
          font-size: clamp(24px,4vw,44px);
          font-weight: 900;
          letter-spacing: 8px;
          color: var(--accent);
          text-shadow: 0 0 30px rgba(245,158,11,0.35), 0 0 60px rgba(245,158,11,0.15);
          line-height: 1;
        }
        .sdk-subtitle {
          font-size: 11px;
          letter-spacing: 5px;
          color: var(--muted);
          margin-top: 6px;
          text-transform: uppercase;
        }
        .sdk-hline {
          border: none;
          border-top: 1px solid var(--border-box);
          margin: 16px auto 0;
          width: 200px;
        }

        /* ── Top controls ── */
        .sdk-top-controls {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          margin-bottom: 20px;
          width: 100%;
          max-width: 900px;
        }

        .sdk-seg {
          display: flex;
          border: 1px solid var(--border-box);
          overflow: hidden;
        }
        .sdk-seg-btn {
          background: transparent;
          border: none;
          color: var(--muted);
          font-family: 'Share Tech Mono', monospace;
          font-size: 11px;
          letter-spacing: 2px;
          padding: 7px 14px;
          cursor: pointer;
          transition: all 0.15s;
          border-right: 1px solid var(--border-box);
          white-space: nowrap;
        }
        .sdk-seg-btn:last-child { border-right: none; }
        .sdk-seg-btn:hover { background: rgba(245,158,11,0.08); color: var(--accent); }
        .sdk-seg-btn.active {
          background: rgba(245,158,11,0.15);
          color: var(--accent);
          font-weight: bold;
        }

        .sdk-btn {
          background: transparent;
          border: 1px solid var(--border-box);
          color: #7a9bb8;
          font-family: 'Share Tech Mono', monospace;
          font-size: 11px;
          letter-spacing: 2px;
          padding: 7px 16px;
          cursor: pointer;
          transition: all 0.15s;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .sdk-btn:hover { border-color: var(--accent2); color: var(--accent2); }
        .sdk-btn.primary { border-color: var(--accent); color: var(--accent); }
        .sdk-btn.primary:hover { background: rgba(245,158,11,0.12); }
        .sdk-btn.danger { border-color: var(--danger); color: var(--danger); }
        .sdk-btn.danger:hover { background: rgba(239,68,68,0.12); }
        .sdk-btn.success { border-color: var(--success); color: var(--success); }
        .sdk-btn.success:hover { background: rgba(34,197,94,0.12); }
        .sdk-btn.notes-on {
          border-color: var(--accent2);
          color: var(--accent2);
          background: rgba(56,189,248,0.08);
          box-shadow: 0 0 10px rgba(56,189,248,0.2);
        }
        .sdk-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        /* ── Main layout ── */
        .sdk-main {
          display: flex;
          gap: 28px;
          align-items: flex-start;
          justify-content: center;
          flex-wrap: wrap;
          width: 100%;
          max-width: 1100px;
        }

        /* ── Board ── */
        .sdk-board-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }

        .sdk-grid {
          border: 3px solid var(--border-box);
          display: inline-grid;
          box-shadow: 0 0 40px rgba(56,189,248,0.06), 0 20px 60px rgba(0,0,0,0.6);
          position: relative;
        }

        .sdk-cell {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          cursor: pointer;
          transition: background 0.08s;
          user-select: none;
        }
        .sdk-cell:hover:not(.sdk-cell--given) {
          filter: brightness(1.3);
        }

        .sdk-cell-num {
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          line-height: 1;
          pointer-events: none;
          transition: color 0.08s;
          letter-spacing: -0.5px;
        }

        .sdk-notes-grid {
          display: grid;
          width: 100%;
          height: 100%;
          padding: 1px;
          pointer-events: none;
        }

        .sdk-note {
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--txt-notes);
          font-family: 'Share Tech Mono', monospace;
          line-height: 1;
        }

        /* ── Side panel ── */
        .sdk-side {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 180px;
          max-width: 220px;
        }

        .sdk-panel {
          border: 1px solid var(--border);
          background: var(--panel);
          padding: 14px 16px;
        }

        .sdk-panel-title {
          font-family: 'Orbitron', sans-serif;
          font-size: 9px;
          letter-spacing: 3px;
          color: var(--muted);
          text-transform: uppercase;
          margin-bottom: 10px;
          border-bottom: 1px solid var(--border);
          padding-bottom: 8px;
        }

        .sdk-stat {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 6px;
          font-size: 12px;
          color: #5a7898;
        }
        .sdk-stat-val {
          font-family: 'Orbitron', sans-serif;
          font-size: 16px;
          color: var(--accent);
        }
        .sdk-stat-val.blue { color: var(--accent2); }
        .sdk-stat-val.green { color: var(--success); }
        .sdk-stat-val.red { color: var(--danger); }

        .sdk-timer {
          font-family: 'Orbitron', sans-serif;
          font-size: 28px;
          font-weight: 700;
          color: var(--accent);
          letter-spacing: 4px;
          text-align: center;
          text-shadow: 0 0 20px rgba(245,158,11,0.4);
          padding: 8px 0;
        }

        .sdk-progress-bar {
          height: 4px;
          background: var(--border);
          margin: 8px 0 2px;
          position: relative;
          overflow: hidden;
        }
        .sdk-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--accent2), var(--accent));
          transition: width 0.3s ease;
          box-shadow: 0 0 8px rgba(245,158,11,0.5);
        }
        .sdk-progress-label {
          font-size: 10px;
          color: var(--muted);
          text-align: right;
          letter-spacing: 1px;
        }

        /* ── Number pad ── */
        .sdk-numpad {
          display: grid;
          gap: 6px;
        }
        .sdk-num-btn {
          background: var(--cell);
          border: 1px solid var(--border);
          color: var(--accent);
          font-family: 'Orbitron', sans-serif;
          font-size: 14px;
          font-weight: 700;
          padding: 10px 6px;
          cursor: pointer;
          transition: all 0.12s;
          letter-spacing: 1px;
        }
        .sdk-num-btn:hover {
          background: rgba(245,158,11,0.12);
          border-color: var(--accent);
          box-shadow: 0 0 12px rgba(245,158,11,0.2);
        }
        .sdk-num-btn.notes-active {
          color: var(--accent2);
          border-color: rgba(56,189,248,0.4);
        }
        .sdk-num-btn.notes-active:hover {
          background: rgba(56,189,248,0.12);
          border-color: var(--accent2);
        }
        .sdk-erase-btn {
          background: var(--cell);
          border: 1px solid var(--border);
          color: var(--muted);
          font-family: 'Share Tech Mono', monospace;
          font-size: 11px;
          letter-spacing: 2px;
          padding: 8px;
          cursor: pointer;
          transition: all 0.12s;
          grid-column: 1 / -1;
        }
        .sdk-erase-btn:hover {
          border-color: var(--danger);
          color: var(--danger);
        }

        /* ── Won overlay ── */
        .sdk-won-overlay {
          position: fixed;
          inset: 0;
          background: rgba(11,15,20,0.92);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          backdrop-filter: blur(6px);
        }
        .sdk-won-box {
          border: 2px solid var(--accent);
          background: var(--panel);
          padding: 44px 52px;
          text-align: center;
          box-shadow: 0 0 80px rgba(245,158,11,0.3), 0 40px 100px rgba(0,0,0,0.8);
          max-width: 400px;
          animation: wonPop 0.4s cubic-bezier(0.34,1.56,0.64,1);
        }
        @keyframes wonPop { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .sdk-won-title {
          font-family: 'Orbitron', sans-serif;
          font-size: 32px;
          font-weight: 900;
          color: var(--accent);
          letter-spacing: 6px;
          text-shadow: 0 0 30px rgba(245,158,11,0.6);
          margin-bottom: 8px;
        }
        .sdk-won-sub {
          font-size: 13px;
          color: var(--muted);
          letter-spacing: 2px;
          margin-bottom: 24px;
        }
        .sdk-won-time {
          font-family: 'Orbitron', sans-serif;
          font-size: 42px;
          color: var(--accent2);
          letter-spacing: 4px;
          margin-bottom: 8px;
          text-shadow: 0 0 20px rgba(56,189,248,0.4);
        }
        .sdk-won-stats {
          display: flex;
          gap: 24px;
          justify-content: center;
          margin-bottom: 28px;
          color: #5a7898;
          font-size: 12px;
          letter-spacing: 1px;
        }
        .sdk-won-stats span { color: var(--accent); font-family: 'Orbitron', sans-serif; font-size: 16px; display: block; }

        .loading-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 60px;
        }
        .loading-ring {
          width: 44px; height: 44px;
          border: 3px solid rgba(245,158,11,0.15);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .loading-text {
          font-family: 'Orbitron', sans-serif;
          font-size: 11px;
          letter-spacing: 4px;
          color: var(--muted);
          animation: blink 1s ease-in-out infinite;
        }
        @keyframes blink { 0%,100%{opacity:1}50%{opacity:0.3} }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border-box); }

        /* ── Mobile sticky numpad ── */
        .sdk-mobile-pad {
          display: none;
        }
        @media (max-width: 768px) {
          .sdk-root { padding-bottom: 220px; }
          .sdk-side .sdk-panel:nth-child(3) { display: none; } /* hide desktop numpad panel */
          .sdk-mobile-pad {
            display: block;
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 90;
            background: rgba(11,15,20,0.97);
            backdrop-filter: blur(10px);
            border-top: 2px solid var(--border-box);
            padding: 10px 10px calc(10px + env(safe-area-inset-bottom, 0px));
            box-shadow: 0 -8px 24px rgba(0,0,0,0.6);
          }
          .sdk-mobile-pad-title {
            font-family: 'Orbitron', sans-serif;
            font-size: 9px;
            letter-spacing: 3px;
            color: var(--muted);
            text-align: center;
            margin-bottom: 8px;
            text-transform: uppercase;
          }
          .sdk-mobile-pad .sdk-numpad {
            gap: 6px;
          }
          .sdk-mobile-pad .sdk-num-btn {
            padding: 14px 4px;
            font-size: 18px;
            min-height: 44px;
          }
          .sdk-mobile-pad .sdk-erase-btn {
            padding: 12px;
            font-size: 12px;
            min-height: 40px;
          }
        }
      `}</style>

      <div className="sdk-root">
        {/* ── Won Overlay ── */}
        {won && (
          <div className="sdk-won-overlay">
            <div className="sdk-won-box">
              <div style={{ fontSize: "44px", marginBottom: "12px" }}>◈</div>
              <div className="sdk-won-title">RISOLTO!</div>
              <div className="sdk-won-sub">Sudoku {SIZE_LABEL[size]} — {DIFF_LABEL[diff]}</div>
              <div className="sdk-won-time">{fmtTime(timer)}</div>
              <div className="sdk-won-stats">
                <div>Errori<span>{mistakes}</span></div>
                <div>Suggerimenti<span>{3 - hintsLeft}</span></div>
              </div>
              <div style={{ display:"flex", gap:"10px", justifyContent:"center" }}>
                <button className="sdk-btn primary" onClick={() => { setWon(false); newGame(); }}>
                  ↺ NUOVA PARTITA
                </button>
                <button className="sdk-btn" onClick={() => setWon(false)}>CHIUDI</button>
              </div>
            </div>
          </div>
        )}

        {/* ── Header ── */}
        <div className="sdk-header">
          <div className="sdk-title">SUDOKU</div>
          <div className="sdk-subtitle">Logic Puzzle Engine · Generazione Procedurale</div>
          <hr className="sdk-hline" />
        </div>

        {/* ── Top Controls ── */}
        <div className="sdk-top-controls">
          <div className="sdk-seg">
            {(["small","medium","large"] as SudokuSize[]).map(s => (
              <button key={s} className={`sdk-seg-btn${size===s?" active":""}`}
                onClick={() => { setSize(s); newGame(s, diff); }}>
                {SIZE_LABEL[s]}
              </button>
            ))}
          </div>
          <div className="sdk-seg">
            {(["facile","normale","difficile"] as SudokuDifficulty[]).map(d => (
              <button key={d} className={`sdk-seg-btn${diff===d?" active":""}`}
                onClick={() => { setDiff(d); newGame(size, d); }}>
                {DIFF_LABEL[d]}
              </button>
            ))}
          </div>
          <button className="sdk-btn primary" onClick={() => newGame()}>↺ NUOVA</button>
          <button className={`sdk-btn${notesMode?" notes-on":""}`} onClick={() => setNotesMode(m => !m)}>
            {notesMode ? "✏ NOTE ON" : "✏ NOTE OFF"}
          </button>
          <button className="sdk-btn" onClick={checkBoard} disabled={!board}>✓ VERIFICA</button>
          <button className="sdk-btn success" onClick={giveHint} disabled={!board || hintsLeft <= 0}>
            ◈ AIUTO ({hintsLeft})
          </button>
          <button className="sdk-btn" onClick={resetBoard} disabled={!board}>⊘ RESET</button>
          <button className="sdk-btn danger" onClick={revealAll} disabled={!board}>▣ RIVELA</button>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="loading-box">
            <div className="loading-ring" />
            <div className="loading-text">GENERAZIONE IN CORSO...</div>
          </div>
        )}

        {/* ── Game Area ── */}
        {!loading && board && solution && (
          <div className="sdk-main">

            {/* ── Grid ── */}
            <div className="sdk-board-wrap">
              <div
                className="sdk-grid"
                style={{
                  gridTemplateColumns: `repeat(${cfg.n}, ${cellSz}px)`,
                  gridTemplateRows:    `repeat(${cfg.n}, ${cellSz}px)`,
                }}
              >
                {board.map((row, r) =>
                  row.map((cell, c) => {
                    const isRight  = (c + 1) % cfg.box === 0 && c < cfg.n - 1;
                    const isBottom = (r + 1) % cfg.box === 0 && r < cfg.n - 1;
                    const isSel    = selected?.[0] === r && selected?.[1] === c;

                    const borderRight  = isRight  ? `2px solid var(--border-box)` : `1px solid var(--border)`;
                    const borderBottom = isBottom ? `2px solid var(--border-box)` : `1px solid var(--border)`;

                    const bg    = getCellBg(r, c);
                    const color = cell.error && cell.value
                      ? "var(--txt-error)"
                      : cell.revealed
                        ? "var(--txt-hint)"
                        : cell.given
                          ? "var(--txt-given)"
                          : "var(--txt-user)";

                    const hasNotes = cell.notes.size > 0 && !cell.value;

                    return (
                      <div
                        key={`${r}-${c}`}
                        data-sdk-cell={`${r}-${c}`}
                        className={`sdk-cell${cell.given ? " sdk-cell--given" : ""}`}
                        style={{
                          width: `${cellSz}px`,
                          height: `${cellSz}px`,
                          background: bg,
                          borderRight,
                          borderBottom,
                          outline: isSel ? "2px solid rgba(56,189,248,0.7)" : "none",
                          outlineOffset: "-2px",
                          zIndex: isSel ? 1 : 0,
                        }}
                        onClick={() => handleCellClick(r, c)}
                      >
                        {hasNotes ? (
                          <div
                            className="sdk-notes-grid"
                            style={{
                              gridTemplateColumns: `repeat(${cfg.box}, 1fr)`,
                              gridTemplateRows:    `repeat(${cfg.box}, 1fr)`,
                            }}
                          >
                            {cfg.symbols.map(sym => (
                              <div key={sym} className="sdk-note"
                                style={{ fontSize: `${noteFont}px`, opacity: cell.notes.has(sym) ? 1 : 0 }}>
                                {sym}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div
                            className="sdk-cell-num"
                            style={{ fontSize: `${numFont}px`, color }}
                          >
                            {cell.value}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Keyboard hint */}
              <div style={{ fontSize:"10px", color:"var(--muted)", letterSpacing:"2px", textAlign:"center" }}>
                FRECCE NAVIGA · N = NOTE · DEL = CANCELLA
              </div>
            </div>

            {/* ── Side Panel ── */}
            <div className="sdk-side">

              {/* Timer */}
              <div className="sdk-panel">
                <div className="sdk-panel-title">⏱ CRONOMETRO</div>
                <div className="sdk-timer">{fmtTime(timer)}</div>
                <div className="sdk-progress-bar">
                  <div className="sdk-progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <div className="sdk-progress-label">{progress}% COMPLETATO</div>
              </div>

              {/* Stats */}
              <div className="sdk-panel">
                <div className="sdk-panel-title">◈ STATISTICHE</div>
                <div className="sdk-stat">
                  <span>Griglia</span>
                  <span className="sdk-stat-val blue">{SIZE_LABEL[size]}</span>
                </div>
                <div className="sdk-stat">
                  <span>Difficoltà</span>
                  <span className="sdk-stat-val">{DIFF_LABEL[diff]}</span>
                </div>
                <div className="sdk-stat">
                  <span>Errori</span>
                  <span className={`sdk-stat-val${mistakes>0?" red":""}`}>{mistakes}</span>
                </div>
                <div className="sdk-stat">
                  <span>Completati</span>
                  <span className="sdk-stat-val green">{completedCount}/{totalCells}</span>
                </div>
                <div className="sdk-stat">
                  <span>Aiuti usati</span>
                  <span className="sdk-stat-val">{3 - hintsLeft}/3</span>
                </div>
                <div className="sdk-stat" style={{ marginTop:"8px", paddingTop:"8px", borderTop:"1px solid var(--border)" }}>
                  <span>Auto-verifica</span>
                  <button
                    onClick={() => setAutoCheck(a => !a)}
                    style={{
                      background: autoCheck ? "rgba(34,197,94,0.15)" : "transparent",
                      border: `1px solid ${autoCheck ? "var(--success)" : "var(--border)"}`,
                      color: autoCheck ? "var(--success)" : "var(--muted)",
                      padding: "2px 8px",
                      cursor: "pointer",
                      fontFamily: "'Share Tech Mono', monospace",
                      fontSize: "10px",
                      letterSpacing: "1px",
                    }}
                  >
                    {autoCheck ? "ON" : "OFF"}
                  </button>
                </div>
              </div>

              {/* Numpad */}
              <div className="sdk-panel">
                <div className="sdk-panel-title">
                  {notesMode ? "✏ INSERISCI NOTA" : "▣ INSERISCI NUMERO"}
                </div>
                <div
                  className="sdk-numpad"
                  style={{
                    gridTemplateColumns: size === "large"
                      ? "repeat(4,1fr)"
                      : size === "small"
                        ? "repeat(2,1fr)"
                        : "repeat(3,1fr)"
                  }}
                >
                  {cfg.symbols.map(sym => (
                    <button
                      key={sym}
                      className={`sdk-num-btn${notesMode ? " notes-active" : ""}`}
                      onClick={() => handleInput(sym)}
                      disabled={!selected || (board[selected[0]][selected[1]].given)}
                    >
                      {sym}
                    </button>
                  ))}
                  <button
                    className="sdk-erase-btn"
                    onClick={() => handleInput("")}
                    disabled={!selected || (board[selected[0]][selected[1]].given)}
                  >
                    ← CANCELLA
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="sdk-panel">
                <div className="sdk-panel-title">LEGENDA</div>
                <div style={{ display:"flex", flexDirection:"column", gap:"5px", fontSize:"11px" }}>
                  {[
                    { color:"var(--txt-given)",  label:"Dato iniziale" },
                    { color:"var(--txt-user)",   label:"Inserito da te" },
                    { color:"var(--txt-error)",  label:"Conflitto" },
                    { color:"var(--txt-hint)",   label:"Suggerito" },
                    { color:"var(--txt-notes)",  label:"Nota a matita" },
                  ].map(({ color, label }) => (
                    <div key={label} style={{ display:"flex", alignItems:"center", gap:"8px", color:"var(--muted)" }}>
                      <div style={{ width:"10px", height:"10px", background:color, borderRadius:"1px", flexShrink:0 }} />
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Mobile Sticky Numpad ── */}
        {!loading && board && (
          <div className="sdk-mobile-pad">
            <div className="sdk-mobile-pad-title">
              {notesMode ? "✏ NOTA" : "▣ NUMERO"} {selected ? `· R${selected[0]+1} C${selected[1]+1}` : "· seleziona una cella"}
            </div>
            <div
              className="sdk-numpad"
              style={{
                display: "grid",
                gridTemplateColumns: size === "large" ? "repeat(8,1fr)" : size === "small" ? "repeat(4,1fr)" : "repeat(9,1fr)",
              }}
            >
              {cfg.symbols.map(sym => (
                <button
                  key={sym}
                  className={`sdk-num-btn${notesMode ? " notes-active" : ""}`}
                  onClick={() => handleInput(sym)}
                  disabled={!selected || (!!selected && board[selected[0]][selected[1]].given)}
                >
                  {sym}
                </button>
              ))}
              <button
                className="sdk-erase-btn"
                onClick={() => handleInput("")}
                disabled={!selected || (!!selected && board[selected[0]][selected[1]].given)}
                style={{ gridColumn: "1 / -1" }}
              >
                ← CANCELLA {notesMode ? "· NOTE ON" : ""}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
