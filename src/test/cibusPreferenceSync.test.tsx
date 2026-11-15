import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, act, waitFor } from "@testing-library/react";
import { useCibusPreferences } from "@/hooks/useCibusPreferences";

const { rows, upsert, maybeSingle } = vi.hoisted(() => ({
  rows: new Map<string, unknown>(),
  upsert: vi.fn(), maybeSingle: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => {
    let owner = "";
    const chain = {
      select: () => chain,
      eq: (key: string, value: string) => { if (key === "user_id") owner = value; return chain; },
      maybeSingle: () => maybeSingle(owner), upsert,
    };
    return chain;
  },
} }));

beforeEach(() => {
  rows.clear(); localStorage.clear(); vi.clearAllMocks();
  maybeSingle.mockImplementation(async (id: string) => ({ data: rows.has(id) ? { value: rows.get(id) } : null, error: null }));
  upsert.mockImplementation(async (row: { user_id: string; value: unknown }) => { rows.set(row.user_id, row.value); return { error: null }; });
});
afterEach(cleanup);

describe("Spesa Smart: preferenze sincronizzate", () => {
  it("salva la scelta nell’account e la rilegge alla riapertura", async () => {
    const { result, unmount } = renderHook(() => useCibusPreferences("account-a", true));
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => result.current.change("gluten", true));
    await waitFor(() => expect(rows.get("account-a")).toEqual(["gluten"]));
    await waitFor(() => expect(result.current.pending).toBe(false));
    unmount(); localStorage.clear();
    const reopened = renderHook(() => useCibusPreferences("account-a", true));
    await waitFor(() => expect(reopened.result.current.selected).toEqual(["gluten"]));
  });
  it("conserva la scelta offline e la invia solo alla riconnessione", async () => {
    const { result, rerender } = renderHook(({ online }) => useCibusPreferences("account-a", online), { initialProps: { online: false } });
    act(() => result.current.change("palm", true));
    expect(result.current.selected).toEqual(["palm"]);
    expect(result.current.pending).toBe(true);
    expect(upsert).not.toHaveBeenCalled();
    rerender({ online: true });
    await waitFor(() => expect(rows.get("account-a")).toEqual(["palm"]));
    await waitFor(() => expect(result.current.pending).toBe(false));
  });
  it("non trasferisce scelte tra account", async () => {
    localStorage.setItem("cibus-food:account-a", JSON.stringify({ selected: ["vegan"], pending: true }));
    const { result } = renderHook(() => useCibusPreferences("account-b", false));
    expect(result.current.selected).toEqual([]);
    expect(result.current.pending).toBe(false);
  });
  it("mantiene la modifica in attesa quando il salvataggio viene rifiutato", async () => {
    upsert.mockResolvedValue({ error: new Error("offline") });
    const { result } = renderHook(() => useCibusPreferences("account-a", true));
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => result.current.change("lactose", true));
    await waitFor(() => expect(upsert).toHaveBeenCalled());
    expect(result.current.pending).toBe(true);
    expect(JSON.parse(localStorage.getItem("cibus-food:account-a") ?? "null")).toEqual({ selected: ["lactose"], pending: true });
  });
});