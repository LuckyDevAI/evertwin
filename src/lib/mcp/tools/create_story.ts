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
  name: "create_story",
  title: "Save life story",
  description: "Save a new text life story (title + content) for the signed-in user.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Short story title."),
    content: z.string().trim().min(1).describe("Full story text."),
    story_date: z.string().optional().describe("Optional date (YYYY-MM-DD) the story refers to."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async ({ title, content, story_date }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const sb = supabaseForUser(ctx);
    const denied = await requireEntitlement(sb, ctx.getUserId());
    if (denied) return denied;
    const { data, error } = await sb
      .from("stories")
      .insert({ user_id: ctx.getUserId(), title, content, story_date: story_date ?? null })
      .select("id,title,story_date,created_at")
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Saved story "${data.title}" (id ${data.id}).` }],
      structuredContent: { story: data },
    };
  },
});
