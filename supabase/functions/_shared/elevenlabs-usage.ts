import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/** Registra un uso di ElevenLabs. Non blocca mai la risposta. */
export async function logElevenLabsUsage(entry: {
  userId?: string | null;
  functionName: string;
  kind?: "tts" | "clone";
  characters?: number;
  success: boolean;
}) {
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await admin.from("elevenlabs_usage").insert({
      user_id: entry.userId ?? null,
      function_name: entry.functionName,
      kind: entry.kind ?? "tts",
      characters: entry.characters ?? 0,
      success: entry.success,
    });
  } catch (e) {
    console.error("logElevenLabsUsage failed:", e);
  }
}
