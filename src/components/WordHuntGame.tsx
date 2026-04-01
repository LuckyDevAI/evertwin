import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, RotateCcw, Timer, Sparkles } from "lucide-react";

// ── Italian word list (common 3-8 letter words) ──────────────────────────────
const WORD_BANK = [
  "casa","sole","mare","vita","anno","uomo","mano","ora","fine","via",
  "sera","rosa","luna","luce","vero","nome","nero","cosa","caro","rete",
  "sano","ramo","lago","arco","olio","vino","rana","muro","pane","sale",
  "riso","neve","nota","cane","gelo","mela","onda","dono","aria","voce",
  "naso","orme","orso","arte","asse","cera","faro","remo","mese","sera",
  "fumo","vaso","lana","mica","toro","fico","dito","moto","lato","filo",
  "nodo","coda","riga","mina","arca","gola","arma","uova","arme","ossa",
  "core","sole","dose","lode","mode","more","nore","sore","tore","fole",
  "amor","cuor","aver","andar","venir","star","fare","dare","dire","aver",
  "caso","raso","vaso","naso","lato","dato","fato","rato","mato","gato",
  "male","tale","vale","sale","cale","pale","rale","fale","dale","gale",
  "mare","care","pare","rare","tare","fare","dare","sare","lare","nare",
  "mano","sano","vano","lano","cano","rano","fano","dano","tano","gano",
  "nero","vero","sero","mero","fero","cero","pero","lero","dero","tero",
  "neve","leve","deve","reve","seve","teve","feve","ceve","beve","peve",
];

// Remove duplicates
const WORDS = [...new Set(WORD_BANK)].filter(w => w.length >= 3 && w.length <= 8);

// ── Letter frequency (Italian-weighted) ──────────────────────────────────────
const LETTERS = "AAAAAEEEEEIIIIOOOOUUUBCCCDDFFGGHHLLLLMMMNNNNPPQRRRRSSSSTTTTVVZZ";

function randomLetter(): string {
  return LETTERS[Math.floor(Math.random() * LETTERS.length)];
}

// ── Grid generation ──────────────────────────────────────────────────────────
const GRID_SIZE = 4;

interface Cell {
  letter: string;
  row: number;
  col: number;
}

function generateGrid(): Cell[][] {
  const grid: Cell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({ letter: randomLetter(), row: r, col: c });
    }
    grid.push(row);
  }
  return grid;
}

// ── Adjacency check ──────────────────────────────────────────────────────────
function isAdjacent(a: Cell, b: Cell): boolean {
  return Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1 && (a.row !== b.row || a.col !== b.col);
}

// ── Find valid words in grid ─────────────────────────────────────────────────
function findValidWords(grid: Cell[][]): Set<string> {
  const valid = new Set<string>();
  const flat = grid.flat();

  function dfs(path: Cell[], word: string) {
    const lower = word.toLowerCase();
    if (lower.length >= 3 && WORDS.includes(lower)) {
      valid.add(lower);
    }
    if (word.length >= 8) return;

    const last = path[path.length - 1];
    for (const cell of flat) {
      if (!path.includes(cell) && isAdjacent(last, cell)) {
        const newWord = word + cell.letter;
        // Only continue if any word starts with this prefix
        const prefix = newWord.toLowerCase();
        if (WORDS.some(w => w.startsWith(prefix))) {
          path.push(cell);
          dfs(path, newWord);
          path.pop();
        }
      }
    }
  }

  for (const cell of flat) {
    dfs([cell], cell.letter);
  }

  return valid;
}

// ── Score calculation ────────────────────────────────────────────────────────
function wordScore(word: string): number {
  switch (word.length) {
    case 3: return 100;
    case 4: return 400;
    case 5: return 800;
    case 6: return 1400;
    case 7: return 1800;
    default: return 2200;
  }
}

// ── Timer format ─────────────────────────────────────────────────────────────
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const GAME_DURATION = 120; // 2 minutes

// ── Component ────────────────────────────────────────────────────────────────
export default function WordHuntGame() {
  const [grid, setGrid] = useState<Cell[][]>(generateGrid);
  const [validWords, setValidWords] = useState<Set<string>>(new Set());
  const [path, setPath] = useState<Cell[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [gameState, setGameState] = useState<"idle" | "playing" | "ended">("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [lastResult, setLastResult] = useState<{ word: string; valid: boolean } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Calculate valid words when grid changes
  useEffect(() => {
    const words = findValidWords(grid);
    setValidWords(words);
  }, [grid]);

  // Timer
  useEffect(() => {
    if (gameState !== "playing") return;
    if (timeLeft <= 0) {
      setGameState("ended");
      return;
    }
    const id = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(id);
  }, [gameState, timeLeft]);

  const startGame = useCallback(() => {
    const newGrid = generateGrid();
    setGrid(newGrid);
    setFoundWords([]);
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setGameState("playing");
    setPath([]);
    setLastResult(null);
  }, []);

  const cellKey = (cell: Cell) => `${cell.row}-${cell.col}`;

  const isInPath = (cell: Cell) => path.some(p => p.row === cell.row && p.col === cell.col);

  const currentWord = path.map(c => c.letter).join("");

  // ── Pointer handlers ───────────────────────────────────────────────────────
  const getCellFromEvent = (e: React.PointerEvent | PointerEvent): Cell | null => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cellW = rect.width / GRID_SIZE;
    const cellH = rect.height / GRID_SIZE;
    const col = Math.floor(x / cellW);
    const row = Math.floor(y / cellH);
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return null;
    return grid[row][col];
  };

  const handlePointerDown = (e: React.PointerEvent, cell: Cell) => {
    if (gameState !== "playing") return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    setPath([cell]);
    setLastResult(null);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || gameState !== "playing") return;
    const cell = getCellFromEvent(e);
    if (!cell) return;

    // Already last in path? ignore
    if (path.length > 0 && path[path.length - 1].row === cell.row && path[path.length - 1].col === cell.col) return;

    // Going back? Remove last
    if (path.length >= 2 && path[path.length - 2].row === cell.row && path[path.length - 2].col === cell.col) {
      setPath(prev => prev.slice(0, -1));
      return;
    }

    // Valid next cell?
    if (!isInPath(cell) && path.length > 0 && isAdjacent(path[path.length - 1], cell)) {
      setPath(prev => [...prev, cell]);
    }
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const word = currentWord.toLowerCase();
    if (word.length >= 3 && validWords.has(word) && !foundWords.includes(word)) {
      setFoundWords(prev => [...prev, word]);
      setScore(prev => prev + wordScore(word));
      setLastResult({ word, valid: true });
    } else if (word.length >= 3) {
      setLastResult({ word, valid: false });
    }

    setPath([]);
  };

  // ── Path line SVG ──────────────────────────────────────────────────────────
  const renderPathLine = () => {
    if (path.length < 2) return null;
    const cellSize = 100 / GRID_SIZE;
    const points = path.map(c => `${c.col * cellSize + cellSize / 2},${c.row * cellSize + cellSize / 2}`).join(" ");
    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          points={points}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        />
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Word Hunt
          </h3>
          <p className="text-xs text-muted-foreground">Collega le lettere adiacenti per formare parole</p>
        </div>
        <Button variant="outline" size="sm" onClick={startGame}>
          <RotateCcw className="h-4 w-4 mr-1" />
          {gameState === "idle" ? "Gioca" : "Nuova"}
        </Button>
      </div>

      {/* Score & Timer bar */}
      <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span className="font-display font-bold text-lg">{score.toLocaleString()}</span>
        </div>
        <div className="text-center">
          {lastResult && (
            <span className={`text-sm font-semibold ${lastResult.valid ? "text-vivid-green" : "text-destructive"}`}>
              {lastResult.word.toUpperCase()} {lastResult.valid ? "✓" : "✗"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-muted-foreground" />
          <span className={`font-display font-bold text-lg ${timeLeft <= 10 ? "text-destructive animate-pulse" : ""}`}>
            {formatTime(timeLeft)}
          </span>
        </div>
      </div>

      {/* Current word display */}
      {isDragging && currentWord.length > 0 && (
        <div className="text-center">
          <span className="font-display text-2xl font-bold tracking-widest text-primary">
            {currentWord}
          </span>
        </div>
      )}

      {/* Grid */}
      <div
        ref={gridRef}
        className="relative aspect-square max-w-xs mx-auto select-none touch-none"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {renderPathLine()}
        <div className="grid grid-cols-4 gap-1.5 h-full">
          {grid.flat().map((cell) => {
            const inPath = isInPath(cell);
            const isHead = path.length > 0 && path[path.length - 1].row === cell.row && path[path.length - 1].col === cell.col;
            return (
              <div
                key={cellKey(cell)}
                onPointerDown={(e) => handlePointerDown(e, cell)}
                className={`
                  relative flex items-center justify-center rounded-xl
                  font-display text-xl sm:text-2xl font-bold
                  cursor-pointer transition-all duration-150
                  ${gameState !== "playing" ? "opacity-50 pointer-events-none" : ""}
                  ${inPath
                    ? isHead
                      ? "bg-primary text-primary-foreground scale-110 shadow-lg shadow-primary/30"
                      : "bg-primary/30 text-primary scale-105"
                    : "bg-card border border-border hover:border-primary/50 text-foreground"
                  }
                `}
              >
                {cell.letter}
              </div>
            );
          })}
        </div>
      </div>

      {/* Found words */}
      {foundWords.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            Parole trovate ({foundWords.length}/{validWords.size}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {foundWords
              .sort((a, b) => b.length - a.length)
              .map((w) => (
                <Badge key={w} variant="secondary" className="font-display uppercase tracking-wider">
                  {w} <span className="ml-1 text-vivid-green">+{wordScore(w)}</span>
                </Badge>
              ))}
          </div>
        </div>
      )}

      {/* Game over */}
      {gameState === "ended" && (
        <div className="text-center p-6 rounded-2xl bg-card border border-border space-y-3">
          <Trophy className="h-10 w-10 mx-auto text-amber-400" />
          <h4 className="font-display text-xl font-bold">Tempo Scaduto!</h4>
          <p className="text-muted-foreground">
            Punteggio: <span className="font-bold text-foreground">{score.toLocaleString()}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {foundWords.length} parole su {validWords.size} possibili
          </p>
          <Button onClick={startGame} variant="glow" className="mt-2">
            <RotateCcw className="h-4 w-4 mr-1" />
            Gioca Ancora
          </Button>
        </div>
      )}

      {/* Idle state */}
      {gameState === "idle" && (
        <div className="text-center p-6 rounded-2xl bg-card border border-border space-y-3">
          <Sparkles className="h-10 w-10 mx-auto text-primary" />
          <h4 className="font-display text-xl font-bold">Pronto a giocare?</h4>
          <p className="text-sm text-muted-foreground">
            Collega lettere adiacenti per formare parole italiane.
            <br />Hai 2 minuti!
          </p>
          <Button onClick={startGame} variant="glow" className="mt-2">
            Inizia Partita
          </Button>
        </div>
      )}
    </div>
  );
}
