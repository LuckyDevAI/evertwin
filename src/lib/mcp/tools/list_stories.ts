import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { requireEntitlement } from "../entitlement";

function supabaseForUser(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default defineTool({
  name: "list_stories",
  title: "List stories",
  description: "List the user's saved life stories (title, date, content preview), newest first.",
  inputSchema: {
    limit: z.number().int().min(1).max(50).optional().describe("Max stories to return (default 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const sb = supabaseForUser(ctx);
    const denied = await requireEntitlement(sb, ctx.getUserId());
    if (denied) return denied;
    const { data, error } = await sb
      .from("stories")
      .select("id,title,story_date,content,created_at")
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const items = (data ?? []).map((s) => ({
      ...s,
      content: s.content?.length > 300 ? s.content.slice(0, 300) + "…" : s.content,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(items, null, 2) }],
      structuredContent: { stories: items },
    };
  },
});
