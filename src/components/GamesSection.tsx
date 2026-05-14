import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Grid3X3, Search, Hash, ArrowLeft, Crown } from "lucide-react";
import CrosswordGame from "./CrosswordGame";
import WordHuntGame from "./WordHuntGame";
import SudokuGame from "./SudokuGame";
import ChessGame from "./ChessGame";

type GameId = "menu" | "crossword" | "wordhunt" | "sudoku" | "chess";

const games = [
  { id: "wordhunt" as const, icon: Search, label: "Word Hunt", desc: "Trova parole trascinando le lettere" },
  { id: "crossword" as const, icon: Grid3X3, label: "Cruciverba", desc: "Cruciverba classico con indizi" },
  { id: "sudoku" as const, icon: Hash, label: "Sudoku", desc: "Riempi la griglia con i numeri" },
  { id: "chess" as const, icon: Crown, label: "Scacchi", desc: "Partita contro il computer" },
];

const VALID: GameId[] = ["menu", "crossword", "wordhunt", "sudoku", "chess"];

const GamesSection = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = (searchParams.get("game") as GameId) || "menu";
  const [activeGame, setActiveGame] = useState<GameId>(VALID.includes(initial) ? initial : "menu");

  useEffect(() => {
    const g = (searchParams.get("game") as GameId) || "menu";
    if (VALID.includes(g) && g !== activeGame) setActiveGame(g);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  if (activeGame === "menu") {
    return (
      <div className="space-y-3">
        <h3 className="text-lg font-display font-bold">🎮 Giochi</h3>
        <div className="grid gap-3">
          {games.map(({ id, icon: Icon, label, desc }) => (
            <button
              key={id}
              onClick={() => setActiveGame(id)}
              className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-accent/50 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-medium">{label}</div>
                <div className="text-sm text-muted-foreground">{desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" onClick={() => {
        const next = new URLSearchParams(searchParams);
        next.delete("game");
        setSearchParams(next, { replace: true });
        setActiveGame("menu");
      }}>
        <ArrowLeft className="h-4 w-4 mr-1" />
        Giochi
      </Button>
      {activeGame === "wordhunt" && <WordHuntGame />}
      {activeGame === "crossword" && <CrosswordGame />}
      {activeGame === "sudoku" && <SudokuGame />}
      {activeGame === "chess" && <ChessGame />}
    </div>
  );
};

export default GamesSection;
