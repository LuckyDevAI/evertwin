import { AlertTriangle, CheckCircle2, CircleHelp } from "lucide-react";
import { checkFoodPreferences, type FoodPreference } from "@/lib/cibusPreferences";
import type { CibusProduct } from "@/lib/cibus";

export function FoodPreferenceChecks({ product, selected }: { product: CibusProduct; selected: FoodPreference[] }) {
  const checks = checkFoodPreferences(product, selected);
  return (
    <section aria-label="Ingredienti e preferenze alimentari" className="space-y-3 border-t border-border pt-3">
      {checks.length > 0 && <div className="space-y-2" role="status">
        <h4 className="font-semibold text-sm">Le tue preferenze</h4>
        {checks.map((check) => <div key={check.id} className="flex items-start gap-2 text-sm">
          {check.status === "conflict" ? <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" /> : check.status === "match" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> : <CircleHelp className="h-5 w-5 shrink-0 text-muted-foreground" />}
          <div className="min-w-0"><p className="font-medium">{check.label} · {check.status === "conflict" ? "Attenzione" : check.status === "match" ? "Dichiarato" : "Da verificare"}</p><p className="text-xs text-muted-foreground">{check.detail}</p></div>
        </div>)}
        <p className="text-xs text-muted-foreground">Il catalogo può essere incompleto o non aggiornato. Controlla sempre l’etichetta sulla confezione.</p>
      </div>}
      <details className="text-sm">
        <summary className="cursor-pointer min-h-11 flex items-center font-medium">Ingredienti e allergeni</summary>
        <p className="pt-2 whitespace-pre-wrap break-words">{product.ingredients || "Ingredienti non disponibili."}</p>
        <p className="pt-2 text-xs text-muted-foreground">Allergeni dichiarati: {product.allergens?.length ? product.allergens.map((x) => x.replace(/^[a-z]{2}:/, "")).join(", ") : "non disponibili"}</p>
        {!!product.traces?.length && <p className="pt-1 text-xs text-muted-foreground">Possibili tracce: {product.traces.map((x) => x.replace(/^[a-z]{2}:/, "")).join(", ")}</p>}
      </details>
    </section>
  );
}