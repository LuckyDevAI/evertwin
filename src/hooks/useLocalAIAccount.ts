import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { readLocal, writeLocal } from "@/lib/userPreferences";
import { AVAILABLE_MODELS } from "@/lib/localAIModels";

export const LOCAL_AI_PREFIX = "local_ai_";
export const LOCAL_AI_SELECTION = "local_ai_selected_model";
export interface ModelDownload { id: string; name: string; downloadedAt: string }
interface AccountModels { selected: string | null; downloads: ModelDownload[]; pending: Record<string, unknown> }
const empty = (): AccountModels => ({ selected: null, downloads: [], pending: {} });
const validId = (id: unknown): id is string => typeof id === "string" && AVAILABLE_MODELS.some(m => m.id === id);
export function validDownload(value: unknown): value is ModelDownload {
  if (!value || typeof value !== "object") return false;
  const d = value as ModelDownload;
  return validId(d.id) && typeof d.name === "string" && typeof d.downloadedAt === "string" && Number.isFinite(Date.parse(d.downloadedAt));
}

/** Each model has its own account row, so downloads on two devices cannot overwrite each other. */
export function useLocalAIAccount(userId: string | null) {
  const key = `local-ai-account:${userId ?? "guest"}`;
  const [state, setState] = useState<AccountModels>(empty);
  const [ready, setReady] = useState(false);
  const currentOwner = useRef(userId);
  currentOwner.current = userId;
  const serial = useRef<Promise<unknown>>(Promise.resolve());

  const sync = useCallback(() => {
    if (!userId) return Promise.resolve();
    serial.current = serial.current.catch(() => {}).then(async () => {
      if (currentOwner.current !== userId) return;
      const local = readLocal<AccountModels>(key, empty());
      for (const [pref, value] of Object.entries(local.pending)) {
        if (currentOwner.current !== userId) return;
        const { error } = await supabase.from("user_preferences").upsert({ user_id: userId, key: pref, value: value as never }, { onConflict: "user_id,key" });
        if (error) continue;
        const latest = readLocal<AccountModels>(key, empty());
        if (JSON.stringify(latest.pending[pref]) === JSON.stringify(value)) {
          delete latest.pending[pref];
          writeLocal(key, latest);
          if (currentOwner.current === userId) setState(latest);
        }
      }
    });
    return serial.current;
  }, [key, userId]);

  useEffect(() => {
    let active = true;
    const local = userId ? readLocal<AccountModels>(key, empty()) : empty();
    setState(local); setReady(false);
    const refresh = async () => {
      if (!userId) { if (active) setReady(true); return; }
      await sync().catch(() => {});
      try {
        const { data, error } = await supabase.from("user_preferences").select("key,value").eq("user_id", userId).like("key", "local\\_ai\\_%");
        if (!active) return;
        const latest = readLocal<AccountModels>(key, empty());
        if (!error && data) {
          for (const row of data) {
            if (row.key in latest.pending) continue;
            if (row.key === LOCAL_AI_SELECTION && validId(row.value)) latest.selected = row.value;
            if (row.key.startsWith("local_ai_download:") && validDownload(row.value)) {
              const record = row.value;
              latest.downloads = [...latest.downloads.filter(d => d.id !== record.id), record];
            }
          }
          writeLocal(key, latest); setState(latest);
        }
      } catch { /* Offline: keep the account-scoped pending copy. */ }
      if (active) setReady(true);
    };
    void refresh();
    window.addEventListener("online", refresh);
    return () => { active = false; window.removeEventListener("online", refresh); };
  }, [key, userId, sync]);

  const update = useCallback((id: string, download: boolean) => {
    if (!userId || currentOwner.current !== userId || !validId(id)) return;
    const model = AVAILABLE_MODELS.find(m => m.id === id);
    if (!model) return;
    const latest = readLocal<AccountModels>(key, empty());
    if (download) {
      const existing = latest.downloads.find(d => d.id === id);
      if (existing) return;
      const record = existing ?? { id, name: model.name, downloadedAt: new Date().toISOString() };
      latest.downloads = [...latest.downloads.filter(d => d.id !== id), record];
      latest.pending[`local_ai_download:${id}`] = record;
    } else {
      latest.selected = id;
      latest.pending[LOCAL_AI_SELECTION] = id;
    }
    writeLocal(key, latest); setState(latest); void sync().catch(() => {});
  }, [key, userId, sync]);
  return { ...state, ready, recordDownload: useCallback((id: string) => update(id, true), [update]), select: useCallback((id: string) => update(id, false), [update]) };
}