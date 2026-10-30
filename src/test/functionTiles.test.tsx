import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FunctionsShowcase from "@/components/FunctionsShowcase";

const navigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>(
    "react-router-dom"
  );
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("@/hooks/useIsNativeApp", () => ({
  useIsNativeIOS: () => false,
  useIsNativeAndroid: () => false,
  useIsNativeApp: () => false,
}));

/** Coppie label → tab attese (una per categoria, incluse le sotto-funzioni giochi). */
const cases: [string, string, string?][] = [
  ["Scacchi", "games", "chess"],
  ["Sudoku", "games", "sudoku"],
  ["Word Hunt", "games", "wordhunt"],
  ["Cruciverba", "games", "crossword"],
  ["Promemoria", "reminders"],
  ["Sveglie", "alarms"],
  ["Meteo", "weather"],
  ["Timer", "timer"],
  ["Spesa Smart", "cibus"],
  ["Parlo con me stesso", "chat"],
  ["Avvocato AI", "avvocato"],
  ["Traduttore", "translator"],
  ["Chiama", "call"],
  ["Telfy", "telfy"],
  ["Profilo", "profile"],
  ["Avi e Prole", "settings"],
  ["Tema", "theme"],
];

describe("Click su icona → apertura funzione corretta", () => {
  beforeEach(() => {
    navigate.mockClear();
    localStorage.clear();
    cleanup();
  });

  it.each(cases)("«%s» apre il tab %s", (label, tab, game) => {
    const onSelectTab = vi.fn();
    render(
      <MemoryRouter>
        <FunctionsShowcase onSelectTab={onSelectTab} renderContent={() => null} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Esplora tutte le funzioni/i }));

    const tile = screen.getAllByRole("button", { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") })[0];
    fireEvent.click(tile);

    expect(onSelectTab).toHaveBeenCalledWith(tab);
    expect(navigate).toHaveBeenCalledWith(
      game ? `/home?tab=${tab}&game=${game}` : `/home?tab=${tab}`,
      { replace: false }
    );
  });
});
