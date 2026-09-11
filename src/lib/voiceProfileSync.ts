// Cloud mirror of the locally analysed voice profiles (voice clone).
// The audio sample stays on the device, but the profile parameters follow the
// account: after a reinstall or on a new device the twin keeps the user's voice.
import { supabase } from "@/integrations/supabase/client";
import { PREF_KEYS, getUserId, loadPreference, savePreference } from "@/lib/userPreferences";
import { listProfiles, saveProfile } from "@/utils/voiceProfileStore";
import type { VoiceProfile } from "@/utils/voiceAnalyzer";

type CloudProfile = Omit<VoiceProfile, "audioBlob">;

/** Upload every local profile (without audio) to the account. */
export async function pushVoiceProfiles(): Promise<void> {
  try {
    const userId = await getUserId();
    if (!userId) return;
    const profiles = await listProfiles();
    const payload: CloudProfile[] = profiles.map(({ audioBlob: _audio, ...rest }) => rest);
    await savePreference(PREF_KEYS.voiceProfiles, payload);
  } catch {
    /* best effort */
  }
}

/**
 * Download the account profiles into IndexedDB.
 * Local profiles win when they already exist (they also carry the audio sample).
 */
export async function pullVoiceProfiles(): Promise<number> {
  try {
    const userId = await getUserId();
    if (!userId) return 0;
    const cloud = await loadPreference<CloudProfile[]>(PREF_KEYS.voiceProfiles);
    if (!Array.isArray(cloud) || cloud.length === 0) return 0;

    const local = await listProfiles();
    const known = new Set(local.map((p) => p.id));
    let restored = 0;
    for (const profile of cloud) {
      if (!profile?.id || known.has(profile.id)) continue;
      await saveProfile(profile as VoiceProfile);
      restored++;
    }
    return restored;
  } catch {
    return 0;
  }
}

/** True when the account has an ElevenLabs cloned voice ready. */
export async function hasCloudClonedVoice(): Promise<boolean> {
  const userId = await getUserId();
  if (!userId) return false;
  const { data } = await supabase
    .from("voice_samples")
    .select("elevenlabs_voice_id")
    .eq("user_id", userId)
    .eq("is_deleted", false)
    .not("elevenlabs_voice_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1);
  return Boolean(data?.length);
}
