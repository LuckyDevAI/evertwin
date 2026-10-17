import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorkoutPlanner from "@/components/WorkoutPlanner";

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/userPreferences", () => ({
  PREF_KEYS: { workoutAge: "workout_age", workouts: "saved_workouts" },
  loadPreference: mocks.load, savePreference: mocks.save,
  hydrate: vi.fn(async (_storage, _key, value) => value), persist: vi.fn(),
}));

beforeEach(() => { mocks.load.mockReset().mockResolvedValue(null); mocks.save.mockReset().mockResolvedValue(undefined); });
afterEach(cleanup);

describe("Workout age", () => {
  it("allows a first digit without clamping or saving, then saves the completed age", async () => {
    render(<WorkoutPlanner />);
    const input = screen.getByLabelText(/Età/);
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.change(input, { target: { value: "5" } });
    expect(input).toHaveValue("5");
    expect(mocks.save).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "57" } });
    expect(input).toHaveValue("57");
    expect(mocks.save).toHaveBeenCalledWith("workout_age", 57);
  });
  it("accepts both inclusive limits 10 and 99", () => {
    render(<WorkoutPlanner />);
    const input = screen.getByLabelText(/Età/);
    for (const age of ["10", "99"]) {
      fireEvent.change(input, { target: { value: age } });
      expect(input).toHaveValue(age);
      expect(mocks.save).toHaveBeenCalledWith("workout_age", Number(age));
    }
  });
  it("does not save out-of-range, incomplete or non-digit ages", () => {
    render(<WorkoutPlanner />);
    const input = screen.getByLabelText(/Età/);
    for (const age of ["09", "100", "-1", "ab", "9", ""]) fireEvent.change(input, { target: { value: age } });
    expect(mocks.save).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(input).toHaveValue("30");
  });
  it("restores age from the account", async () => {
    mocks.load.mockResolvedValue(62);
    render(<WorkoutPlanner />);
    await waitFor(() => expect(screen.getByLabelText(/Età/)).toHaveValue("62"));
    expect(mocks.load).toHaveBeenCalledWith("workout_age");
    expect(mocks.save).not.toHaveBeenCalled();
  });
});