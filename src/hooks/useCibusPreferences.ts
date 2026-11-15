import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PREF_KEYS, readLocal, writeLocal } from "@/lib/userPreferences";
import { normalizeFoodPreferences, type FoodPreference } from "@/lib/cibusPreferences";

interface LocalFoodPreferences { selected: FoodPreference[]; pending: boolean }
export function useCibusPreferences(userId: string | null, online: boolean) {
  const storageKey = `cibus-food:${userId ?? "signed-out"}`;
  const [selected, setSelected] = useState<FoodPreference[]>(() => normalizeFoodPreferences(readLocal<LocalFoodPreferences | null>(storageKey, null)?.selected));
  const [ready, setReady] = useState(!online);
  const [pending, setPending] = useState(() => Boolean(readLocal<LocalFoodPreferences | null>(storageKey, null)?.pending));
  const serial = useRef<Promise<unknown>>(Promise.resolve());
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const sync = useCallback((value: FoodPreference[]) => {
    if (!userId || !online) return;
    serial.current = serial.current.then(async () => {
      if (!mounted.current) return;
      const { error } = await supabase.from("user_preferences").upsert({ user_id: userId, key: PREF_KEYS.cibusFood, value }, { onConflict: "user_id,key" });
      if (error || !mounted.current) return;
      const latest = readLocal<LocalFoodPreferences | null>(storageKey, null);
      if (JSON.stringify(latest?.selected) === JSON.stringify(value)) {
        writeLocal(storageKey, { selected: value, pending: false });
        setPending(false);
      }
    }).catch(() => {});
  }, [userId, online, storageKey]);

  useEffect(() => {
    let active = true;
    if (!userId || !online) { setReady(true); return; }
    const local = readLocal<LocalFoodPreferences | null>(storageKey, null);
    if (local?.pending) { sync(normalizeFoodPreferences(local.selected)); setReady(true); return; }
    setReady(false);
    supabase.from("user_preferences").select("value").eq("user_id", userId).eq("key", PREF_KEYS.cibusFood).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          const value = normalizeFoodPreferences(data.value);
          setSelected(value);
          writeLocal(storageKey, { selected: value, pending: false });
        }
        setReady(true);
      });
    return () => { active = false; };
  }, [userId, online, storageKey, sync]);

  const change = (id: FoodPreference, enabled: boolean) => {
    const value = normalizeFoodPreferences(enabled ? [...selected, id] : selected.filter((x) => x !== id));
    setSelected(value);
    setPending(true);
    writeLocal(storageKey, { selected: value, pending: true });
    sync(value);
  };
  return { selected, change, ready, pending };
}