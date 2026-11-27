import { describe, it, expect } from "vitest";
import { matchVoiceFunction, stripVoiceCommand } from "@/lib/voiceFunctionMatch";

const labels = ["Cruciverba", "Telfy", "Spesa", "Spesa Smart", "Promemoria", "Time Machine", "Mio Calendario", "Scacchi"];

describe("apertura funzioni a voce", () => {
  it("«Apri cruciverba» apre Cruciverba", () => {
    expect(matchVoiceFunction("Apri cruciverba", labels)).toBe("Cruciverba");
  });
  it("tollera piccoli errori di riconoscimento come «cruciverca»", () => {
    expect(matchVoiceFunction("apri cruciverca", labels)).toBe("Cruciverba");
  });
  it("funziona anche senza «apri»", () => {
    expect(matchVoiceFunction("Telfy", labels)).toBe("Telfy");
  });
  it("preferisce il nome più lungo: «apri spesa smart»", () => {
    expect(matchVoiceFunction("apri spesa smart", labels)).toBe("Spesa Smart");
  });
  it("una parola generica non apre nulla", () => {
    expect(matchVoiceFunction("giochi", labels)).toBeNull();
    expect(stripVoiceCommand("Apri i giochi")).toBe("giochi");
  });
});
