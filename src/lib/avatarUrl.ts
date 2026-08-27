import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "profile-avatars";
const PUBLIC_MARKER = `/storage/v1/object/public/${BUCKET}/`;
const SIGN_MARKER = `/storage/v1/object/sign/${BUCKET}/`;

/** Durata dell'URL firmato (1 ora) e margine di rigenerazione anticipata (5 minuti). */
const SIGNED_URL_TTL = 60 * 60;
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

type CacheEntry = { url: string; expiresAt: number };
const signedUrlCache = new Map<string, CacheEntry>();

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

/** Rimuove dalla cache l'URL firmato di un avatar (es. dopo un nuovo upload). */
export const invalidateAvatarUrl = (stored?: string | null) => {
  if (!stored) {
    signedUrlCache.clear();
    return;
  }
  const path = extractAvatarPath(stored);
  if (path) signedUrlCache.delete(path);
};

export const resolveAvatarUrl = async (
  stored: string | null | undefined,
  options?: { forceRefresh?: boolean }
): Promise<string | null> => {
  if (!stored) return null;

  const path = extractAvatarPath(stored);
  if (!path) return stored; // URL esterno già utilizzabile

  const cached = signedUrlCache.get(path);
  if (!options?.forceRefresh && cached && cached.expiresAt - Date.now() > REFRESH_MARGIN_MS) {
    return cached.url;
  }

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL);

  if (error || !data?.signedUrl) {
    console.error("resolveAvatarUrl error:", error?.message);
    signedUrlCache.delete(path);
    return cached?.url ?? null;
  }

  signedUrlCache.set(path, {
    url: data.signedUrl,
    expiresAt: Date.now() + SIGNED_URL_TTL * 1000,
  });
  return data.signedUrl;
};

/**
 * Restituisce un URL firmato sempre valido per l'avatar indicato.
 * Accetta sia un path relativo sia un URL firmato (anche scaduto) e
 * rigenera automaticamente il link prima della scadenza, al ritorno in
 * foreground e in caso di errore di caricamento dell'immagine.
 */
export const useSignedAvatarUrl = (stored: string | null | undefined) => {
  const [url, setUrl] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const clearTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const load = async (forceRefresh = false) => {
      const next = await resolveAvatarUrl(stored, { forceRefresh });
      if (cancelled) return;
      setUrl(next);

      const path = extractAvatarPath(stored);
      if (!path) return;
      const entry = signedUrlCache.get(path);
      if (!entry) return;

      clearTimer();
      const delay = Math.max(30_000, entry.expiresAt - Date.now() - REFRESH_MARGIN_MS);
      timerRef.current = setTimeout(() => load(true), delay);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };

    load();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [stored]);

  /** Da collegare a <img onError> per rigenerare subito un link scaduto. */
  const refresh = async () => {
    const next = await resolveAvatarUrl(stored, { forceRefresh: true });
    setUrl(next);
  };

  return { url, refresh };
};
