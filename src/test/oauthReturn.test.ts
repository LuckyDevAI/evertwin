import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), setSession: vi.fn(), save: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: mocks.getSession, setSession: mocks.setSession } } }));
vi.mock("@/lib/durableSession", () => ({ saveDurableSession: mocks.save }));
const tokens = { access_token: "test-access", refresh_token: "test-refresh" };
const session = { ...tokens, user: { id: "test-account" } };

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  mocks.getSession.mockResolvedValue({ data: { session: null } });
  mocks.setSession.mockResolvedValue({ data: { session }, error: null });
  mocks.save.mockResolvedValue(undefined);
});

describe("route-independent OAuth return", () => {
  it.each(["/", "/login", "/home", "/.lovable/oauth/consent"])("establishes and persists the returned account on %s", async path => {
    const mod = await import("@/lib/oauthReturn");
    window.history.replaceState({}, "", `${path}?access_token=test-access&refresh_token=test-refresh&redirect=%2Fhome&__lovable_token=preview`);
    mod.captureOAuthReturn();
    expect(window.location.pathname).toBe(path);
    expect(new URLSearchParams(window.location.search).get("__lovable_token")).toBe("preview");
    expect(new URLSearchParams(window.location.search).get("redirect")).toBe("/home");
    expect(window.location.href).not.toContain("test-access");
    expect(await mod.completeOAuthReturn()).toEqual({ status: "success" });
    expect(mocks.setSession).toHaveBeenCalledExactlyOnceWith(tokens);
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith(tokens);
    expect(sessionStorage.getItem(mod.OAUTH_PAYLOAD_KEY)).toBeNull();
    expect(localStorage.getItem("eterny_login_ts")).not.toBeNull();
  });

  it("consumes hash tokens and removes provider secrets while preserving other parameters", async () => {
    const mod = await import("@/lib/oauthReturn");
    window.history.replaceState({}, "", "/home?native=true#access_token=test-access&refresh_token=test-refresh&provider_token=private&tab=profile");
    mod.captureOAuthReturn();
    expect(window.location.search).toBe("?native=true");
    expect(window.location.hash).toBe("#tab=profile");
    expect(await mod.completeOAuthReturn()).toEqual({ status: "success" });
  });

  it("shares one session write and waits for durable persistence", async () => {
    const mod = await import("@/lib/oauthReturn");
    sessionStorage.setItem(mod.OAUTH_PAYLOAD_KEY, JSON.stringify(tokens));
    let finishSave: (() => void) | undefined;
    mocks.save.mockImplementation(() => new Promise<void>(resolve => { finishSave = resolve; }));
    const first = mod.completeOAuthReturn();
    expect(mod.completeOAuthReturn()).toBe(first);
    await vi.waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
    expect(sessionStorage.getItem(mod.OAUTH_PAYLOAD_KEY)).not.toBeNull();
    finishSave?.();
    expect(await first).toEqual({ status: "success" });
    expect(await mod.completeOAuthReturn()).toEqual({ status: "success" });
    expect(mocks.setSession).toHaveBeenCalledTimes(1);
  });

  it("does not replay tokens already applied by the client's URL detector", async () => {
    const mod = await import("@/lib/oauthReturn");
    sessionStorage.setItem(mod.OAUTH_PAYLOAD_KEY, JSON.stringify(tokens));
    mocks.getSession.mockResolvedValue({ data: { session } });
    expect(await mod.completeOAuthReturn()).toEqual({ status: "success" });
    expect(mocks.setSession).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledWith(tokens);
  });

  it("returned tokens replace an older account rather than reusing its backup", async () => {
    const mod = await import("@/lib/oauthReturn");
    sessionStorage.setItem(mod.OAUTH_PAYLOAD_KEY, JSON.stringify(tokens));
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: "old", refresh_token: "old", user: { id: "old-account" } } } });
    expect(await mod.completeOAuthReturn()).toEqual({ status: "success" });
    expect(mocks.setSession).toHaveBeenCalledExactlyOnceWith(tokens);
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith(tokens);
  });

  it("returns an explicit failure without saving or automatically replaying rejected tokens", async () => {
    const mod = await import("@/lib/oauthReturn");
    sessionStorage.setItem(mod.OAUTH_PAYLOAD_KEY, JSON.stringify(tokens));
    mocks.setSession.mockResolvedValue({ data: { session: null }, error: new Error("rejected") });
    expect(await mod.completeOAuthReturn()).toEqual({ status: "error" });
    expect(await mod.completeOAuthReturn()).toEqual({ status: "error" });
    expect(mocks.setSession).toHaveBeenCalledTimes(1);
    expect(mocks.save).not.toHaveBeenCalled();
    expect(localStorage.getItem("eterny_login_ts")).toBeNull();
    mod.discardOAuthReturn();
    expect(sessionStorage.getItem(mod.OAUTH_PAYLOAD_KEY)).toBeNull();
  });

  it("leaves ordinary and partial-token URLs unchanged", async () => {
    const mod = await import("@/lib/oauthReturn");
    window.history.replaceState({}, "", "/login?__lovable_token=preview&access_token=partial#section");
    mod.captureOAuthReturn();
    expect(window.location.search).toBe("?__lovable_token=preview&access_token=partial");
    expect(window.location.hash).toBe("#section");
    expect(await mod.completeOAuthReturn()).toEqual({ status: "none" });
    expect(mocks.setSession).not.toHaveBeenCalled();
  });
});