import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PREF_KEYS, hydrate, persist, readLocal } from "@/lib/userPreferences";

const CHESS_LS = "chessSavedGame";


// ── Types ────────────────────────────────────────────────────────────────────
type PieceType = "P" | "R" | "N" | "B" | "Q" | "K";
type Color = "w" | "b";
type Piece = { type: PieceType; color: Color };
type Square = Piece | null;
type Board = Square[][];
type Move = { from: [number, number]; to: [number, number]; promotion?: PieceType };
type Difficulty = "easy" | "normal" | "expert";
type GameStatus = "playing" | "check" | "checkmate" | "stalemate" | "timeout";
type TimeOption = 5 | 10 | 20 | 30 | 60;
type ChessSaved = {
  board: Board;
  turn: Color;
  ep: [number, number] | null;
  cs: CastleRights;
  diff: Difficulty;
  hist: string[];
  lastMv: Move | null;
  timeOpt: TimeOption;
  wTime: number;
  bTime: number;
  started: boolean;
  timeoutLoser: Color | null;
};

interface CastleRights { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean }

// ── Initial Board ────────────────────────────────────────────────────────────
function createInitialBoard(): Board {
  const b: Board = Array(8).fill(null).map(() => Array(8).fill(null));
  const order: PieceType[] = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  order.forEach((t, i) => {
    b[0][i] = { type: t, color: "b" };
    b[7][i] = { type: t, color: "w" };
  });
  for (let i = 0; i < 8; i++) {
    b[1][i] = { type: "P", color: "b" };
    b[6][i] = { type: "P", color: "w" };
  }
  return b;
}

// ── Chess Logic ──────────────────────────────────────────────────────────────
const opp = (c: Color): Color => c === "w" ? "b" : "w";
const inB = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

function rawMoves(board: Board, r: number, c: number, ep: [number, number] | null): [number, number][] {
  const p = board[r][c]; if (!p) return [];
  const { type, color } = p;
  const moves: [number, number][] = [];
  const dir = color === "w" ? -1 : 1;

  if (type === "P") {
    if (inB(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      const start = color === "w" ? 6 : 1;
      if (r === start && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir, nc = c + dc;
      if (inB(nr, nc) && (board[nr][nc]?.color === opp(color) || (ep && ep[0] === nr && ep[1] === nc)))
        moves.push([nr, nc]);
    }
  } else if (type === "N") {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]] as [number,number][]) {
      const nr = r + dr, nc = c + dc;
      if (inB(nr, nc) && board[nr][nc]?.color !== color) moves.push([nr, nc]);
    }
  } else if (type === "K") {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] as [number,number][]) {
      const nr = r + dr, nc = c + dc;
      if (inB(nr, nc) && board[nr][nc]?.color !== color) moves.push([nr, nc]);
    }
  } else {
    const dirs: [number,number][] =
      type === "R" ? [[0,1],[0,-1],[1,0],[-1,0]] :
      type === "B" ? [[1,1],[1,-1],[-1,1],[-1,-1]] :
                    [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inB(nr, nc)) {
        if (board[nr][nc]) { if (board[nr][nc]!.color === opp(color)) moves.push([nr, nc]); break; }
        moves.push([nr, nc]);
        nr += dr; nc += dc;
      }
    }
  }
  return moves;
}

function inCheck(board: Board, color: Color): boolean {
  let kr = -1, kc = -1;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    if (board[r][c]?.type === "K" && board[r][c]?.color === color) { kr = r; kc = c; }
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    if (board[r][c]?.color === opp(color) && rawMoves(board, r, c, null).some(([mr, mc]) => mr === kr && mc === kc)) return true;
  return false;
}

function doMove(board: Board, mv: Move, ep: [number, number] | null): Board {
  const nb = board.map(row => [...row]);
  const [fr, fc] = mv.from, [tr, tc] = mv.to;
  const piece = nb[fr][fc]!;
  nb[tr][tc] = mv.promotion ? { type: mv.promotion, color: piece.color } : { ...piece };
  nb[fr][fc] = null;
  if (piece.type === "P" && ep && tr === ep[0] && tc === ep[1])
    nb[piece.color === "w" ? tr + 1 : tr - 1][tc] = null;
  if (piece.type === "K") {
    if (tc - fc === 2) { nb[tr][tc - 1] = nb[tr][7]; nb[tr][7] = null; }
    if (fc - tc === 2) { nb[tr][tc + 1] = nb[tr][0]; nb[tr][0] = null; }
  }
  return nb;
}

function legalMoves(board: Board, color: Color, ep: [number, number] | null, cs: CastleRights): Move[] {
  const moves: Move[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (board[r][c]?.color !== color) continue;
    for (const [tr, tc] of rawMoves(board, r, c, ep)) {
      const isPromo = board[r][c]?.type === "P" && (color === "w" ? tr === 0 : tr === 7);
      const promos: (PieceType | undefined)[] = isPromo ? ["Q", "R", "B", "N"] : [undefined];
      for (const promo of promos) {
        const mv: Move = { from: [r, c], to: [tr, tc], promotion: promo };
        if (!inCheck(doMove(board, mv, ep), color)) moves.push(mv);
      }
    }
  }
  const row = color === "w" ? 7 : 0;
  if (!inCheck(board, color)) {
    const kK = color === "w" ? cs.wK : cs.bK;
    const kQ = color === "w" ? cs.wQ : cs.bQ;
    if (kK && !board[row][5] && !board[row][6]) {
      const b1 = doMove(board, { from: [row,4], to: [row,5] }, null);
      if (!inCheck(b1, color)) {
        const b2 = doMove(b1, { from: [row,5], to: [row,6] }, null);
        if (!inCheck(b2, color)) moves.push({ from: [row,4], to: [row,6] });
      }
    }
    if (kQ && !board[row][3] && !board[row][2] && !board[row][1]) {
      const b1 = doMove(board, { from: [row,4], to: [row,3] }, null);
      if (!inCheck(b1, color)) {
        const b2 = doMove(b1, { from: [row,3], to: [row,2] }, null);
        if (!inCheck(b2, color)) moves.push({ from: [row,4], to: [row,2] });
      }
    }
  }
  return moves;
}

// ── AI Engine ────────────────────────────────────────────────────────────────
const PV: Record<PieceType, number> = { P:100, N:320, B:330, R:500, Q:900, K:20000 };
const PST: Record<PieceType, number[][]> = {
  P: [[0,0,0,0,0,0,0,0],[50,50,50,50,50,50,50,50],[10,10,20,30,30,20,10,10],[5,5,10,25,25,10,5,5],[0,0,0,20,20,0,0,0],[5,-5,-10,0,0,-10,-5,5],[5,10,10,-20,-20,10,10,5],[0,0,0,0,0,0,0,0]],
  N: [[-50,-40,-30,-30,-30,-30,-40,-50],[-40,-20,0,0,0,0,-20,-40],[-30,0,10,15,15,10,0,-30],[-30,5,15,20,20,15,5,-30],[-30,0,15,20,20,15,0,-30],[-30,5,10,15,15,10,5,-30],[-40,-20,0,5,5,0,-20,-40],[-50,-40,-30,-30,-30,-30,-40,-50]],
  B: [[-20,-10,-10,-10,-10,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,10,10,5,0,-10],[-10,5,5,10,10,5,5,-10],[-10,0,10,10,10,10,0,-10],[-10,10,10,10,10,10,10,-10],[-10,5,0,0,0,0,5,-10],[-20,-10,-10,-10,-10,-10,-10,-20]],
  R: [[0,0,0,0,0,0,0,0],[5,10,10,10,10,10,10,5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[0,0,0,5,5,0,0,0]],
  Q: [[-20,-10,-10,-5,-5,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,5,5,5,0,-10],[-5,0,5,5,5,5,0,-5],[0,0,5,5,5,5,0,-5],[-10,5,5,5,5,5,0,-10],[-10,0,5,0,0,0,0,-10],[-20,-10,-10,-5,-5,-10,-10,-20]],
  K: [[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-20,-30,-30,-40,-40,-30,-30,-20],[-10,-20,-20,-20,-20,-20,-20,-10],[20,20,0,0,0,0,20,20],[20,30,10,0,0,10,30,20]],
};

function evalBoard(board: Board): number {
  let s = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c]; if (!p) continue;
    const v = PV[p.type] + PST[p.type][p.color === "w" ? r : 7 - r][c];
    s += p.color === "w" ? v : -v;
  }
  return s;
}

function minimax(board: Board, depth: number, alpha: number, beta: number, max: boolean,
  ep: [number, number] | null, cs: CastleRights): number {
  const color: Color = max ? "w" : "b";
  if (depth === 0) return evalBoard(board);
  const mvs = legalMoves(board, color, ep, cs);
  if (!mvs.length) return inCheck(board, color) ? (max ? -99999 : 99999) : 0;
  if (max) {
    let best = -Infinity;
    for (const mv of mvs) {
      const v = minimax(doMove(board, mv, ep), depth - 1, alpha, beta, false, null, cs);
      best = Math.max(best, v); alpha = Math.max(alpha, v);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of mvs) {
      const v = minimax(doMove(board, mv, ep), depth - 1, alpha, beta, true, null, cs);
      best = Math.min(best, v); beta = Math.min(beta, v);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function bestMove(board: Board, color: Color, depth: number, ep: [number, number] | null, cs: CastleRights): Move | null {
  const mvs = legalMoves(board, color, ep, cs);
  if (!mvs.length) return null;
  if (depth === 0) return mvs[Math.floor(Math.random() * mvs.length)];
  mvs.sort(() => Math.random() - 0.5);
  const max = color === "w";
  let bestV = max ? -Infinity : Infinity;
  let best = mvs[0];
  for (const mv of mvs) {
    const v = minimax(doMove(board, mv, ep), depth - 1, -Infinity, Infinity, !max, null, cs);
    if (max ? v > bestV : v < bestV) { bestV = v; best = mv; }
  }
  return best;
}

const DEPTH: Record<Difficulty, number> = { easy: 1, normal: 3, expert: 4 };

// ── Piece Symbols ─────────────────────────────────────────────────────────────
// Use filled glyphs for BOTH colors so shape/size match; color differentiates.
const SYM: Record<string, string> = {
  wK:"♚",wQ:"♛",wR:"♜",wB:"♝",wN:"♞",wP:"♟",
  bK:"♚",bQ:"♛",bR:"♜",bB:"♝",bN:"♞",bP:"♟",
};

// ── Component ────────────────────────────────────────────────────────────────
export default function ChessGame() {
  const [board, setBoard] = useState<Board>(createInitialBoard);
  const [turn, setTurn] = useState<Color>("w");
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [legals, setLegals] = useState<Move[]>([]);
  const [ep, setEp] = useState<[number, number] | null>(null);
  const [cs, setCs] = useState<CastleRights>({ wK: true, wQ: true, bK: true, bQ: true });
  const [diff, setDiff] = useState<Difficulty>("normal");
  const [status, setStatus] = useState<GameStatus>("playing");
  const [thinking, setThinking] = useState(false);
  const [hist, setHist] = useState<string[]>([]);
  const [lastMv, setLastMv] = useState<Move | null>(null);
  const [promo, setPromo] = useState<{ from: [number,number]; to: [number,number] } | null>(null);
  const [timeOpt, setTimeOpt] = useState<TimeOption>(10);
  const [wTime, setWTime] = useState<number>(10 * 60);
  const [bTime, setBTime] = useState<number>(10 * 60);
  const [started, setStarted] = useState(false);
  const [timeoutLoser, setTimeoutLoser] = useState<Color | null>(null);
  const histRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);

  // ── Cross-device persistence (local + account cloud) ───────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = readLocal<ChessSaved | null>(CHESS_LS, null);
      const saved = await hydrate<ChessSaved | null>(
        CHESS_LS,
        PREF_KEYS.chessState,
        local,
        v => !v || !v.board
      );
      if (!cancelled && saved?.board) {
        setBoard(saved.board);
        setTurn(saved.turn);
        setEp(saved.ep);
        setCs(saved.cs);
        setDiff(saved.diff);
        setHist(saved.hist);
        setLastMv(saved.lastMv);
        setTimeOpt(saved.timeOpt);
        setWTime(saved.wTime);
        setBTime(saved.bTime);
        setStarted(saved.started);
        setTimeoutLoser(saved.timeoutLoser);
      }
      hydrated.current = true;
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    persist<ChessSaved>(CHESS_LS, PREF_KEYS.chessState, {
      board, turn, ep, cs, diff, hist, lastMv, timeOpt, wTime, bTime, started, timeoutLoser,
    });
  }, [board, turn, ep, cs, diff, hist, lastMv, timeOpt, wTime, bTime, started, timeoutLoser]);



  useEffect(() => {
    const mvs = legalMoves(board, turn, ep, cs);
    if (!mvs.length) setStatus(inCheck(board, turn) ? "checkmate" : "stalemate");
    else if (inCheck(board, turn)) setStatus("check");
    else setStatus("playing");
  }, [board, turn, ep, cs]);

  useEffect(() => { histRef.current?.scrollTo(0, histRef.current.scrollHeight); }, [hist]);

  const updCs = (from: [number,number], piece: Piece): CastleRights => {
    const nc = { ...cs };
    if (piece.type === "K") { if (piece.color === "w") { nc.wK = nc.wQ = false; } else { nc.bK = nc.bQ = false; } }
    if (from[0] === 7 && from[1] === 7) nc.wK = false;
    if (from[0] === 7 && from[1] === 0) nc.wQ = false;
    if (from[0] === 0 && from[1] === 7) nc.bK = false;
    if (from[0] === 0 && from[1] === 0) nc.bQ = false;
    return nc;
  };

  const toNot = (mv: Move, b: Board) => {
    const F = "abcdefgh", R = "87654321";
    const p = b[mv.from[0]][mv.from[1]];
    return `${p?.type==="P"?"":p?.type??""}${b[mv.to[0]][mv.to[1]]?"x":""}${F[mv.to[1]]}${R[mv.to[0]]}${mv.promotion?"="+mv.promotion:""}`;
  };

  const execMove = useCallback((mv: Move, b: Board, curEp: [number,number]|null, curCs: CastleRights, t: Color) => {
    const piece = b[mv.from[0]][mv.from[1]]!;
    const nb = doMove(b, mv, curEp);
    const nc = updCs(mv.from, piece);
    const newEp: [number,number]|null = (piece.type === "P" && Math.abs(mv.to[0]-mv.from[0]) === 2)
      ? [(mv.from[0]+mv.to[0])/2, mv.from[1]] : null;
    setBoard(nb); setTurn(t === "w" ? "b" : "w"); setEp(newEp); setCs(nc);
    setLastMv(mv); setHist(h => [...h, toNot(mv, b)]);
    setSel(null); setLegals([]);
    setStarted(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cs]);

  // Countdown timer — decrements the side on move once game has started
  useEffect(() => {
    if (!started) return;
    if (status === "checkmate" || status === "stalemate" || status === "timeout") return;
    const id = setInterval(() => {
      if (turn === "w") {
        setWTime(t => {
          if (t <= 1) { setTimeoutLoser("w"); setStatus("timeout"); return 0; }
          return t - 1;
        });
      } else {
        setBTime(t => {
          if (t <= 1) { setTimeoutLoser("b"); setStatus("timeout"); return 0; }
          return t - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [started, turn, status]);

  // Turno dell'IA. Ricalcolato ad ogni cambio di posizione: se la finestra
  // viene chiusa (tasto Home) mentre l'IA sta pensando, al rientro la mossa
  // riparte da sola invece di restare bloccata.
  useEffect(() => {
    const over = status === "checkmate" || status === "stalemate" || status === "timeout";
    if (turn !== "b" || over) {
      setThinking(false);
      return;
    }
    let cancelled = false;
    setThinking(true);
    timer.current = setTimeout(() => {
      if (cancelled) return;
      const mv = bestMove(board, "b", DEPTH[diff], ep, cs);
      if (mv) execMove(mv, board, ep, cs, "b");
      setThinking(false);
    }, 200);
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
      setThinking(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status, diff, board, ep, cs]);

  const handleClick = (r: number, c: number) => {
    if (turn !== "w" || status === "checkmate" || status === "stalemate" || status === "timeout" || thinking) return;
    if (sel) {
      const mv = legals.find(m => m.to[0] === r && m.to[1] === c);
      if (mv) {
        if (board[sel[0]][sel[1]]?.type === "P" && (r === 0 || r === 7) && !mv.promotion) {
          setPromo({ from: sel, to: [r, c] }); return;
        }
        execMove(mv, board, ep, cs, "w"); return;
      }
    }
    if (board[r][c]?.color === "w") {
      setSel([r, c]);
      setLegals(legalMoves(board, "w", ep, cs).filter(m => m.from[0] === r && m.from[1] === c));
    } else { setSel(null); setLegals([]); }
  };

  const doPromo = (type: PieceType) => {
    if (!promo) return;
    execMove({ from: promo.from, to: promo.to, promotion: type }, board, ep, cs, "w");
    setPromo(null);
  };

  const reset = (nextTime?: TimeOption) => {
    if (timer.current) clearTimeout(timer.current);
    const t = nextTime ?? timeOpt;
    setBoard(createInitialBoard()); setTurn("w"); setSel(null); setLegals([]);
    setEp(null); setCs({ wK:true, wQ:true, bK:true, bQ:true });
    setStatus("playing"); setLastMv(null); setHist([]); setPromo(null); setThinking(false);
    setWTime(t * 60); setBTime(t * 60); setStarted(false); setTimeoutLoser(null);
  };

  const isLeg = (r: number, c: number) => legals.some(m => m.to[0] === r && m.to[1] === c);
  const isLast = (r: number, c: number) => !!lastMv && (
    (lastMv.from[0]===r&&lastMv.from[1]===c)||(lastMv.to[0]===r&&lastMv.to[1]===c));
  const isSel = (r: number, c: number) => !!sel && sel[0]===r && sel[1]===c;

  const fmtTime = (s: number) => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  const statusText = () => {
    if (status==="timeout") return timeoutLoser==="w" ? "⏰ Tempo scaduto — Nero vince!" : "⏰ Tempo scaduto — Bianco vince!";
    if (status==="checkmate") return turn==="w" ? "♚ Nero vince — Scacco Matto!" : "♔ Bianco vince — Scacco Matto!";
    if (status==="stalemate") return "Stallo — Patta!";
    if (status==="check") return turn==="w" ? "⚠️ Scacco al Re Bianco!" : "⚠️ Scacco al Re Nero!";
    if (thinking) return "⏳ L'IA sta pensando…";
    return turn==="w" ? "♔ Tocca a te" : "♚ Tocca al Nero";
  };

  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-display font-bold">♟ Scacchi</h2>
        <p className="text-sm text-muted-foreground">Gioca contro l'IA — Tu sei il Bianco</p>
      </div>

      {/* Difficulty */}
      <div className="flex items-center justify-center gap-2">
        {(["easy","normal","expert"] as Difficulty[]).map(d => (
          <Button
            key={d}
            variant={diff === d ? "default" : "outline"}
            size="sm"
            onClick={() => { setDiff(d); reset(); }}
          >
            {{"easy":"🌱 Facile","normal":"⚔️ Normale","expert":"🔥 Esperto"}[d]}
          </Button>
        ))}
      </div>

      {/* Time control — selectable before start */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {([5,10,20,30,60] as TimeOption[]).map(t => (
          <Button
            key={t}
            variant={timeOpt === t ? "default" : "outline"}
            size="sm"
            disabled={started && status === "playing"}
            onClick={() => { setTimeOpt(t); reset(t); }}
            title={started ? "Termina o resetta la partita per cambiare il tempo" : ""}
          >
            ⏱ {t} min
          </Button>
        ))}
      </div>

      {/* Live clocks */}
      <div className="flex items-center justify-center gap-3">
        <div className={`px-4 py-2 rounded-lg border font-mono text-lg tabular-nums ${turn==="w" && started && status!=="timeout" && status!=="checkmate" && status!=="stalemate" ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground"}`}>
          ♔ {fmtTime(wTime)}
        </div>
        <div className={`px-4 py-2 rounded-lg border font-mono text-lg tabular-nums ${turn==="b" && started && status!=="timeout" && status!=="checkmate" && status!=="stalemate" ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground"}`}>
          ♚ {fmtTime(bTime)}
        </div>
      </div>

      {/* Status */}
      <div className="text-center">
        <Badge variant={status === "checkmate" || status === "timeout" ? "destructive" : status === "check" ? "secondary" : "outline"} className={`text-sm px-3 py-1 ${thinking ? "animate-pulse" : ""}`}>
          {statusText()}
        </Badge>
      </div>


      {/* Board + History */}
      <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4">
        {/* Board — full device width */}
        <div className="relative w-screen -mx-4 lg:mx-0 lg:w-auto px-1 lg:px-0">
          {(() => {
            const sq = "min(64px, calc((100vw - 32px) / 8))";
            return (
          <>
          {/* Promotion overlay */}
          {promo && (
            <div className="absolute inset-0 bg-background/90 z-30 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm">
              <p className="text-sm font-semibold mb-3 text-foreground">Promozione Pedone</p>
              <div className="flex gap-2">
                {(["Q","R","B","N"] as PieceType[]).map(t => (
                  <button
                    key={t}
                    className="text-4xl p-3 rounded-lg bg-card border-2 border-primary hover:bg-accent hover:scale-110 transition-all cursor-pointer"
                    onClick={() => doPromo(t)}
                    style={{ color: "#f5f5f5", textShadow: "0 2px 4px rgba(0,0,0,0.8)" }}
                  >
                    {SYM[`w${t}`]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Column labels */}
          <div className="flex pl-5">
            {"abcdefgh".split("").map(f => (
              <div key={f} className="text-center text-[11px] font-bold font-mono" style={{ width: sq, color: "hsl(var(--vivid-blue))" }}>{f}</div>
            ))}
          </div>

          <div className="flex">
            {/* Row labels */}
            <div className="flex flex-col">
              {"87654321".split("").map(r => (
                <div key={r} className="flex items-center justify-center w-5 text-[11px] font-bold font-mono" style={{ height: sq, color: "hsl(var(--vivid-blue))" }}>{r}</div>
              ))}
            </div>

            {/* Board grid */}
            <div
              className="rounded-lg overflow-hidden"
              style={{
                border: "3px solid hsl(var(--vivid-blue))",
                boxShadow: "0 0 30px hsl(var(--vivid-blue) / 0.4), 0 10px 40px rgba(0,0,0,0.6)",
              }}
            >
              {board.map((row, r) => (
                <div key={r} className="flex">
                  {row.map((piece, c) => {
                    const light = (r+c)%2===0;
                    const s = isSel(r,c), last = isLast(r,c), leg = isLeg(r,c), cap = leg && !!board[r][c];
                    const isKingInCheck = piece?.type === "K" && piece.color === turn && status === "check";
                    return (
                      <div
                        key={c}
                        onClick={() => handleClick(r,c)}
                        className="relative flex items-center justify-center transition-all duration-100 select-none"
                        style={{
                          width: sq,
                          height: sq,
                          background: s
                            ? "linear-gradient(135deg, hsl(var(--vivid-green) / 0.85), hsl(var(--vivid-green) / 0.6))"
                            : last
                            ? "linear-gradient(135deg, hsl(45 100% 60% / 0.75), hsl(45 100% 50% / 0.5))"
                            : isKingInCheck
                            ? "linear-gradient(135deg, hsl(var(--vivid-red) / 0.85), hsl(var(--vivid-red) / 0.55))"
                            : light
                            ? "linear-gradient(135deg, #f0d9b5, #e8c896)"
                            : "linear-gradient(135deg, #b58863, #8b5a2b)",
                          cursor: (board[r][c]?.color === "w" || leg) ? "pointer" : "default",
                          boxShadow: s || last ? "inset 0 0 0 2px rgba(255,255,255,0.4)" : "none",
                        }}
                      >
                        {/* Legal move dot */}
                        {leg && !cap && (
                          <div
                            className="absolute w-[32%] h-[32%] rounded-full z-10"
                            style={{
                              background: "hsl(var(--vivid-green))",
                              boxShadow: "0 0 12px hsl(var(--vivid-green) / 0.8)",
                            }}
                          />
                        )}
                        {/* Capture ring */}
                        {cap && (
                          <div
                            className="absolute inset-1 rounded-full z-10"
                            style={{
                              border: "3px solid hsl(var(--vivid-red))",
                              boxShadow: "0 0 12px hsl(var(--vivid-red) / 0.8)",
                            }}
                          />
                        )}
                        {piece && (
                          <span
                            className="leading-none z-20"
                            style={{
                              fontSize: `calc(${sq} * 0.78)`,
                              color: piece.color === "b" ? "#1a1a1a" : "#fafafa",
                              filter: piece.color === "b"
                                ? "drop-shadow(0 1px 2px rgba(255,255,255,0.5)) drop-shadow(0 2px 3px rgba(0,0,0,0.4))"
                                : "drop-shadow(0 1px 2px rgba(0,0,0,0.9)) drop-shadow(0 0 1px rgba(0,0,0,0.8))",
                            }}
                          >
                            {SYM[`${piece.color}${piece.type}`]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          </>
            );
          })()}
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-48 space-y-3">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Cronologia</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div ref={histRef} className="max-h-[200px] lg:max-h-[320px] overflow-y-auto space-y-0.5 text-sm">
                {!hist.length ? (
                  <p className="text-xs text-muted-foreground italic">Inizia a giocare…</p>
                ) : (
                  hist.reduce<React.ReactNode[]>((acc, mv, i) => {
                    if (i%2===0) acc.push(
                      <div key={i} className={`flex gap-2 px-1.5 py-0.5 rounded text-xs ${i%4===0 ? "bg-muted/30" : ""}`}>
                        <span className="text-muted-foreground min-w-[18px] font-mono">{Math.floor(i/2)+1}.</span>
                        <span className="text-foreground">{mv}</span>
                        {hist[i+1] && <span className="text-muted-foreground">{hist[i+1]}</span>}
                      </div>
                    );
                    return acc;
                  }, [])
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-1 text-xs text-muted-foreground">
              <div>Mosse: <span className="text-foreground font-medium">{hist.length}</span></div>
              <div>Turno: <span className="text-foreground font-medium">{turn === "w" ? "Bianco" : "Nero"}</span></div>
              <div>IA: <span className="text-foreground font-medium">{diff === "easy" ? "Facile" : diff === "normal" ? "Normale" : "Esperto"}</span></div>
            </CardContent>
          </Card>

          <Button variant="outline" size="sm" className="w-full" onClick={() => reset()}>
            ↺ Nuova Partita
          </Button>
        </div>
      </div>
    </div>
  );
}
