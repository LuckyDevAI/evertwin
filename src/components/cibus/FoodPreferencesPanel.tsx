import { Leaf } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { FOOD_PREFERENCES, type FoodPreference } from "@/lib/cibusPreferences";

export function FoodPreferencesPanel({ selected, onChange, ready, pending }: {
  selected: FoodPreference[]; onChange: (id: FoodPreference, enabled: boolean) => void; ready: boolean; pending: boolean;
}) {
  return <section aria-label="Preferenze alimentari" className="space-y-3">
    <h3 className="flex items-center gap-2 text-lg font-semibold"><Leaf className="h-5 w-5 text-primary" />Preferenze alimentari</h3>
    <div className="divide-y divide-border">
      {FOOD_PREFERENCES.map(({ id, label }) => <label key={id} className="flex items-center justify-between gap-3 py-3 min-h-12" htmlFor={`food-${id}`}>
        <span className="text-sm font-medium">{label}</span><Switch id={`food-${id}`} checked={selected.includes(id)} disabled={!ready} onCheckedChange={(enabled) => onChange(id, enabled)} />
      </label>)}
    </div>
    <p className="text-xs text-muted-foreground" role="status">{!ready ? "Caricamento preferenze…" : pending ? "Salvate sul dispositivo · sincronizzazione in attesa" : "Preferenze dell’account"}</p>
  </section>;
}