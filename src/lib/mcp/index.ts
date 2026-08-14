import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getProfileTool from "./tools/get_profile";
import listStoriesTool from "./tools/list_stories";
import createStoryTool from "./tools/create_story";
import listRemindersTool from "./tools/list_reminders";
import createReminderTool from "./tools/create_reminder";
import listMemoriesTool from "./tools/list_memories";

// The OAuth issuer MUST be the direct Supabase host built from the project ref.
// VITE_SUPABASE_PROJECT_ID is inlined at build time, keeping this file import-safe.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "gemello-3ai-mcp",
  title: "Gemello AGI",
  version: "0.1.0",
  instructions:
    "Tools to read and update the signed-in user's Gemello AGI digital twin: profile & subscription, life stories, memories, and reminders. All tools run as the authenticated user and respect the app's row-level security.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    getProfileTool,
    listStoriesTool,
    createStoryTool,
    listMemoriesTool,
    listRemindersTool,
    createReminderTool,
  ],
});
