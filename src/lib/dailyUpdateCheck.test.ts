import { describe, it, expect } from "vitest";
import { shouldRunDailyCheck, localDayKey, extractEntryScript } from "./dailyUpdateCheck";

describe("daily update check", () => {
  it("runs on first launch of a new day", () => {
    expect(shouldRunDailyCheck("2026-10-29", new Date(2026, 9, 30, 8))).toBe(true);
  });
  it("does not run again the same day", () => {
    expect(shouldRunDailyCheck(localDayKey(new Date(2026, 9, 30, 8)), new Date(2026, 9, 30, 23))).toBe(false);
  });
  it("runs when never checked", () => {
    expect(shouldRunDailyCheck(null)).toBe(true);
  });
  it("extracts entry script", () => {
    expect(extractEntryScript('<script type="module" crossorigin src="/assets/index-abc.js"></script>')).toBe("/assets/index-abc.js");
  });
});
