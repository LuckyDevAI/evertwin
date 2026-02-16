import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useVoiceClone() {
  const [voiceProfile, setVoiceProfile] = useState<any>(null);

  async function createVoiceProfile(samples: Blob[]) {
    // Upload samples to storage, then invoke edge function
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const sampleIds: string[] = [];

    for (let i = 0; i < samples.length; i++) {
      const fileName = `sample_${Date.now()}_${i}.webm`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("voice-samples")
        .upload(filePath, samples[i], { contentType: "audio/webm" });

      if (uploadError) throw uploadError;

      const { data: row, error: insertError } = await supabase
        .from("voice_samples")
        .insert({
          user_id: user.id,
          file_name: fileName,
          file_path: filePath,
          file_type: "audio/webm",
          status: "pending",
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      sampleIds.push(row.id);
    }

    const { data, error } = await supabase.functions.invoke("clone-voice", {
      body: { sampleIds },
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    setVoiceProfile(data);
    return data.voiceProfile ?? data.voiceId;
  }

  return { voiceProfile, createVoiceProfile };
}
