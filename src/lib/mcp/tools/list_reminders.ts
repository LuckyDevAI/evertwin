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
  name: "list_reminders",
  title: "List reminders",
  description: "List the user's active reminders, upcoming first.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).optional().describe("Max reminders (default 30)."),
    include_inactive: z.boolean().optional().describe("Include inactive reminders (default false)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, include_inactive }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const sb = supabaseForUser(ctx);
    const denied = await requireEntitlement(sb, ctx.getUserId());
    if (denied) return denied;
    let q = sb
      .from("reminders")
      .select("id,title,description,remind_at,recurrence_type,is_active")
      .eq("is_deleted", false)
      .order("remind_at", { ascending: true })
      .limit(limit ?? 30);
    if (!include_inactive) q = q.eq("is_active", true);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { reminders: data ?? [] },
    };
  },
});
