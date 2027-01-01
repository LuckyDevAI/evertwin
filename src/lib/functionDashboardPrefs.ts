import { organizerConfig, personalFeatures } from './personalOrganizers';

export type DashboardPrefs = {
  recent: string[];
  usage: Record<string, number>;
  favorites: string[];
};

const LABEL_RENAMES: Record<string, string> = {
  Cibus: "Spesa Smart",
  VoiceSuite: "Addestrami",
  "World Alert": "Globe Alert",
  Timer: "Sveglie",
  Cronometro: "Sveglie",
  ...Object.fromEntries(personalFeatures.map(id => [organizerConfig[id].it, 'Personale'])),
};

const currentLabel = (label: string) => LABEL_RENAMES[label] ?? label;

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