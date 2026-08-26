import { supabase } from "@/integrations/supabase/client";

const BUCKET = "profile-avatars";
const PUBLIC_MARKER = `/storage/v1/object/public/${BUCKET}/`;
const SIGN_MARKER = `/storage/v1/object/sign/${BUCKET}/`;

/**
 * Il bucket profile-avatars è privato: gli URL "public" non funzionano.
 * Questa utility normalizza qualsiasi valore salvato in profiles.avatar_url
 * (path relativo, vecchio URL pubblico o URL firmato scaduto) e restituisce
 * un URL firmato valido per la visualizzazione.
 */
export const extractAvatarPath = (stored: string | null | undefined): string | null => {
  if (!stored) return null;
  const value = stored.trim();
  if (!value) return null;

  for (const marker of [PUBLIC_MARKER, SIGN_MARKER]) {
    const idx = value.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(value.slice(idx + marker.length).split("?")[0]);
    }
  }

  // URL esterno (es. avatar Google/Apple): lo usiamo così com'è
  if (/^https?:\/\//i.test(value)) return null;

  return value.replace(/^\/+/, "").split("?")[0];
};

export const resolveAvatarUrl = async (
  stored: string | null | undefined
): Promise<string | null> => {
  if (!stored) return null;

  const path = extractAvatarPath(stored);
  if (!path) return stored; // URL esterno già utilizzabile

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error || !data?.signedUrl) {
    console.error("resolveAvatarUrl error:", error?.message);
    return null;
  }
  return data.signedUrl;
};
