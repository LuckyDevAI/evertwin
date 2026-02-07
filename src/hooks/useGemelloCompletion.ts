import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface GemelloCompletion {
  percent: number;
  details: { label: string; done: boolean }[];
}

export const useGemelloCompletion = (userId: string | undefined): GemelloCompletion => {
  const [completion, setCompletion] = useState<GemelloCompletion>({ percent: 0, details: [] });

  useEffect(() => {
    if (!userId) return;

    const check = async () => {
      const checks: { label: string; done: boolean }[] = [];

      // 1. Profilo (nome + cognome)
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name, avatar_url, birth_date")
        .eq("user_id", userId)
        .single();
      checks.push({ label: "Profilo completo", done: !!(profile?.first_name && profile?.last_name) });
      checks.push({ label: "Foto profilo", done: !!profile?.avatar_url });
      checks.push({ label: "Data di nascita", done: !!profile?.birth_date });

      // 2. Ricordi/foto
      const { count: memoriesCount } = await supabase
        .from("memories")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Foto caricate", done: (memoriesCount || 0) > 0 });

      // 3. Video
      const { count: videosCount } = await supabase
        .from("videos")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Video caricati", done: (videosCount || 0) > 0 });

      // 4. Campioni vocali
      const { count: voiceCount } = await supabase
        .from("voice_samples")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Campioni vocali", done: (voiceCount || 0) > 0 });

      // 5. Storie
      const { count: storiesCount } = await supabase
        .from("stories")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Storie scritte", done: (storiesCount || 0) > 0 });

      // 6. Promemoria
      const { count: remindersCount } = await supabase
        .from("reminders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Promemoria", done: (remindersCount || 0) > 0 });

      // 7. Routine
      const { count: routinesCount } = await supabase
        .from("routines")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Routine", done: (routinesCount || 0) > 0 });

      // 8. Eredi
      const { count: heirsCount } = await supabase
        .from("heirs")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", userId);
      checks.push({ label: "Eredi configurati", done: (heirsCount || 0) > 0 });

      // 9. Social links
      const { count: socialCount } = await supabase
        .from("social_links")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Social collegati", done: (socialCount || 0) > 0 });

      // 10. Salute
      const { count: healthCount } = await supabase
        .from("health_metrics")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Dati salute", done: (healthCount || 0) > 0 });

      // 11. Sport
      const { count: sportCount } = await supabase
        .from("sport_activities")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Attività sportive", done: (sportCount || 0) > 0 });

      // 12. Lavoro
      const { count: workCount } = await supabase
        .from("work_experiences")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Esperienze lavorative", done: (workCount || 0) > 0 });

      // 13. Musica
      const { count: musicCount } = await supabase
        .from("music_preferences")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);
      checks.push({ label: "Musica preferita", done: (musicCount || 0) > 0 });

      const doneCount = checks.filter(c => c.done).length;
      const percent = Math.round((doneCount / checks.length) * 100);

      setCompletion({ percent, details: checks });
    };

    check();
  }, [userId]);

  return completion;
};
