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
  name: "create_reminder",
  title: "Create reminder",
  description: "Create a new reminder for the signed-in user. Provide title and an ISO 8601 datetime.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Short reminder title."),
    remind_at: z.string().describe("ISO 8601 datetime (e.g. 2026-01-15T09:00:00Z)."),
    description: z.string().optional().describe("Optional details."),
    recurrence_type: z.enum(["once", "daily", "weekly", "monthly", "yearly"]).optional().describe("Recurrence (default 'once')."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async ({ title, remind_at, description, recurrence_type }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const when = new Date(remind_at);
    if (isNaN(when.getTime())) {
      return { content: [{ type: "text", text: "Invalid remind_at datetime" }], isError: true };
    }
    const sb = supabaseForUser(ctx);
    const denied = await requireEntitlement(sb, ctx.getUserId());
    if (denied) return denied;
    const { data, error } = await sb
      .from("reminders")
      .insert({
        user_id: ctx.getUserId(),
        title,
        description: description ?? null,
        remind_at: when.toISOString(),
        recurrence_type: recurrence_type ?? "once",
        is_active: true,
      })
      .select("id,title,remind_at,recurrence_type")
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Reminder "${data.title}" set for ${data.remind_at}.` }],
      structuredContent: { reminder: data },
    };
  },
});
