import { readFileSync } from "node:fs";
import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAQ_FUNCTION_KNOWLEDGE } from "../../supabase/functions/_shared/faq-function-catalog";

function handler({ guestAllowed = true, userId = null as string | null } = {}) {
  const insert = vi.fn(() => ({
    select: () => ({ single: async () => ({ data: { id: "conversation-1" }, error: null }) }),
  }));
  const rpc = vi.fn().mockResolvedValue({ data: guestAllowed, error: null });
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    limit: async () => ({ data: [], error: null }),
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: userId ? { id: userId } : null } }) },
    from: (table: string) => table === "faq_conversations" ? { insert } : query,
    rpc,
  };
  const aiChat = vi.fn().mockResolvedValue({
    response: new Response(JSON.stringify({ choices: [{ message: { content: "Risposta di prova" } }] }), { status: 200 }),
  });
  const source = readFileSync("supabase/functions/faq-chat/index.ts", "utf8")
    .replace(/^import .*;\n/gm, "");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  let callback: ((req: Request) => Promise<Response>) | undefined;
  const env: Record<string, string> = {
    SUPABASE_URL: "https://backend.fixture",
    SUPABASE_SERVICE_ROLE_KEY: "fixture-service-secret",
    SUPABASE_ANON_KEY: "fixture-anon",
    LOVABLE_API_KEY: "fixture-ai",
  };
  new Function("serve", "createClient", "aiChat", "FAQ_FUNCTION_KNOWLEDGE", "FAQ_GUEST_LIMIT", "FAQ_GUEST_WINDOW_SECONDS", "Deno", "crypto", compiled)(
    (fn: typeof callback) => { callback = fn; },
    () => client,
    aiChat,
    FAQ_FUNCTION_KNOWLEDGE,
    5,
    3600,
    { env: { get: (key: string) => env[key] } },
    globalThis.crypto,
  );
  if (!callback) throw new Error("Handler F.A.Q. non registrato");
  return { call: callback, aiChat, insert, rpc };
}

function request(guest: boolean) {
  return new Request("https://edge.fixture/faq-chat", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${guest ? "fixture-anon" : "fixture-user-token"}`,
      "Content-Type": "application/json",
      "cf-connecting-ip": "203.0.113.10",
      "user-agent": "faq-test",
    },
    body: JSON.stringify({ action: "ask", question: "Come funziona Telfy?" }),
  });
}

beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

describe("faq-chat — accesso pubblico protetto", () => {
  it("risponde a un ospite usando la quota, senza salvare la conversazione", async () => {
    const { call, aiChat, insert, rpc } = handler();
    const response = await call(request(true));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ answer: "Risposta di prova" });
    expect(rpc).toHaveBeenCalledWith("consume_faq_guest_quota", {
      p_visitor_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
      p_limit: 5,
      p_window_seconds: 3600,
    });
    expect(aiChat).toHaveBeenCalledTimes(1);
    expect(aiChat.mock.calls[0][0].messages[0].content).toContain("Telfy");
    expect(insert).not.toHaveBeenCalled();
  });

  it("oltre la quota non chiama l'AI e spiega il limite", async () => {
    const { call, aiChat } = handler({ guestAllowed: false });
    const response = await call(request(true));
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("5 domande all'ora") });
    expect(aiChat).not.toHaveBeenCalled();
  });

  it("un utente registrato conserva la propria conversazione senza quota ospite", async () => {
    const { call, insert, rpc } = handler({ userId: "account-1" });
    const response = await call(request(false));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ conversationId: "conversation-1" });
    expect(rpc).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "account-1" }));
  });
});
