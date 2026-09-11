// Verifica del ruolo admin eseguita con il client service-role.
// Evita errori "permission denied for function has_role" legati ai grant
// del ruolo del chiamante e registra esplicitamente eventuali errori RPC.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

export async function isAdminUser(userId: string): Promise<boolean> {
  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data, error } = await admin.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (error) {
      console.error("has_role check failed:", error.message);
      return false;
    }
    return Boolean(data);
  } catch (e) {
    console.error("has_role check exception:", String(e).slice(0, 200));
    return false;
  }
}
