export type DashboardPrefs = {
  recent: string[];
  usage: Record<string, number>;
  favorites: string[];
};

const currentLabel = (label: string) => label === "Cibus" ? "Spesa Smart" : label;

/** Preserve saved shortcuts and usage when a function's display name changes. */
export function normalizeDashboardPrefs(prefs: DashboardPrefs): DashboardPrefs {
  const usage: Record<string, number> = {};
  for (const [label, count] of Object.entries(prefs.usage || {})) {
    const key = currentLabel(label);
    usage[key] = (usage[key] || 0) + count;
  }
  return {
    recent: [...new Set((prefs.recent || []).map(currentLabel))],
    favorites: [...new Set((prefs.favorites || []).map(currentLabel))],
    usage,
  };
}