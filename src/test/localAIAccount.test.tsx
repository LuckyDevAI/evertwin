import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useLocalAIAccount, LOCAL_AI_SELECTION } from "@/hooks/useLocalAIAccount";
import { AVAILABLE_MODELS } from "@/lib/localAIModels";
const { rows, upsert, query } = vi.hoisted(() => ({ rows: new Map<string, { key: string; value: unknown }>(), upsert: vi.fn(), query: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  let owner = "";
  const chain = { select: () => chain, eq: (_key: string, id: string) => { owner = id; return chain; }, like: () => query(owner), upsert };
  return chain;
} } }));
const first = AVAILABLE_MODELS[0];
const second = AVAILABLE_MODELS[1];
beforeEach(() => {
  localStorage.clear(); rows.clear(); vi.clearAllMocks();
  query.mockImplementation(async (owner: string) => ({ data: [...rows.entries()].filter(([key]) => key.startsWith(owner + ":")).map(([, row]) => row), error: null }));
  upsert.mockImplementation(async (row: { user_id: string; key: string; value: unknown }) => {
    rows.set(row.user_id + ":" + row.key, { key: row.key, value: row.value }); return { error: null };
  });
});
afterEach(cleanup);
describe("AI Locale: account e dispositivi", () => {
  it("salva nome e data del download e li rilegge su un nuovo dispositivo", async () => {
    const hook = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    act(() => hook.result.current.recordDownload(first.id));
    await waitFor(() => expect(rows.size).toBe(1));
    const record = hook.result.current.downloads[0];
    expect(record).toEqual({ id: first.id, name: "SmolLM2 360M", downloadedAt: expect.any(String) });
    expect(Number.isFinite(Date.parse(record.downloadedAt))).toBe(true);
    hook.unmount(); localStorage.clear();
    const otherDevice = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(otherDevice.result.current.downloads).toEqual([record]));
  });
  it("ripristina il modello selezionato alla riapertura", async () => {
    const hook = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    act(() => hook.result.current.select(second.id));
    await waitFor(() => expect(rows.get("account-a:" + LOCAL_AI_SELECTION)?.value).toBe(second.id));
    hook.unmount(); localStorage.clear();
    const reopened = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(reopened.result.current.selected).toBe(second.id));
  });
  it("non trasferisce download e selezione tra due account", async () => {
    const hook = renderHook(({ user }) => useLocalAIAccount(user), { initialProps: { user: "account-a" } });
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    act(() => { hook.result.current.recordDownload(first.id); hook.result.current.select(first.id); });
    await waitFor(() => expect(rows.size).toBe(2));
    hook.rerender({ user: "account-b" });
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    expect(hook.result.current.downloads).toEqual([]); expect(hook.result.current.selected).toBeNull();
    expect([...rows.keys()].some(key => key.startsWith("account-b:"))).toBe(false);
  });
  it("recupera un download registrato offline dopo riapertura", async () => {
    upsert.mockResolvedValue({ error: { message: "offline" } });
    const hook = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(hook.result.current.ready).toBe(true));
    act(() => hook.result.current.recordDownload(first.id));
    await waitFor(() => expect(upsert).toHaveBeenCalled());
    hook.unmount();
    upsert.mockImplementation(async (row: { user_id: string; key: string; value: unknown }) => { rows.set(row.user_id + ":" + row.key, row); return { error: null }; });
    const reopened = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(rows.size).toBe(1));
    await waitFor(() => expect(Object.keys(reopened.result.current.pending)).toHaveLength(0));
  });
  it("aggiungere un altro modello non sovrascrive download fatti altrove", async () => {
    rows.set("account-a:local_ai_download:" + second.id, { key: "local_ai_download:" + second.id, value: { id: second.id, name: second.name, downloadedAt: "2026-12-01T10:00:00Z" } });
    const hook = renderHook(() => useLocalAIAccount("account-a"));
    await waitFor(() => expect(hook.result.current.downloads).toHaveLength(1));
    act(() => hook.result.current.recordDownload(first.id));
    await waitFor(() => expect(rows.size).toBe(2));
    expect(hook.result.current.downloads.map(d => d.id).sort()).toEqual([first.id, second.id].sort());
  });
});