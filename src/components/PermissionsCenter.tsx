import { useEffect, useState } from "react";
import { Camera, Mic, MapPin, Bell, Wifi, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import { startPermissionMonitor, type PermissionSnapshot, type PermState } from "@/lib/permissionMonitor";
import { requestDevicePermission, openDevicePermissionSettings, type PermKind } from "@/lib/devicePermissions";

const ROWS: { kind: PermKind; icon: typeof Camera; it: [string, string]; en: [string, string] }[] = [
  { kind: "camera", icon: Camera, it: ["Fotocamera", "Per scansionare i prodotti in Spesa Smart e scattare foto ai tuoi ricordi."], en: ["Camera", "To scan products in Spesa Smart and take photos of your memories."] },
  { kind: "microphone", icon: Mic, it: ["Microfono", "Per parlare con il tuo gemello digitale, Addestrami e i comandi vocali."], en: ["Microphone", "To talk to your digital twin, Train Me and voice commands."] },
  { kind: "location", icon: MapPin, it: ["Posizione approssimativa", "Per Globe Alert «Vicino a me». Mai la posizione precisa."], en: ["Approximate location", "For Globe Alert “Near me”. Never your precise location."] },
  { kind: "notifications", icon: Bell, it: ["Notifiche", "Per le chiamate di Telfy, sveglie, promemoria e allerte."], en: ["Notifications", "For Telfy calls, alarms, reminders and alerts."] },
];

export default function PermissionsCenter() {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === "it";
  const [snap, setSnap] = useState<PermissionSnapshot | null>(null);
  const [busy, setBusy] = useState<PermKind | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => startPermissionMonitor(setSnap), []);

  const settings = async (kind: PermKind) => {
    setBusy(kind);
    try {
      const opened = await openDevicePermissionSettings();
      setFeedback(opened
        ? (it ? "Attiva il permesso nelle impostazioni, poi torna nell'app." : "Enable the permission in settings, then return to the app.")
        : (it ? "Apri le impostazioni del telefono → App → Gemello AGI → Autorizzazioni o Notifiche. Nel browser, usa le impostazioni del sito." : "Open phone Settings → Apps → Gemello AGI → Permissions or Notifications. In a browser, use site settings."));
    } finally { setBusy(null); }
  };

  const ask = async (kind: PermKind) => {
    setBusy(kind);
    setFeedback(null);
    try {
      const state = await requestDevicePermission(kind);
      setSnap((s) => ({ ...(s ?? { camera: "prompt", microphone: "prompt", location: "prompt", notifications: "prompt" }), [kind]: state }));
      setFeedback(state === "granted"
        ? (it ? "Autorizzazione attivata." : "Permission enabled.")
        : (it ? "Autorizzazione non attivata. Se non compare la richiesta, usa «Impostazioni»." : "Permission not enabled. If no prompt appears, use “Settings”."));
    } catch {
      setFeedback(it ? "Richiesta non riuscita. Controlla le impostazioni del telefono o del sito." : "Request failed. Check your phone or site settings.");
    } finally { setBusy(null); }
  };

  const label = (s: PermState | undefined) =>
    s === "granted" ? (it ? "Consentito" : "Allowed") : s === "denied" ? (it ? "Bloccato" : "Blocked") : "";

  return (
    <div className="space-y-2" data-testid="permissions-center">
      <div className="flex items-start gap-3 rounded-lg border border-border p-3">
        <Wifi className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">{it ? "Internet" : "Internet"}</p>
          <p className="text-xs text-muted-foreground">{it ? "Non richiede autorizzazione. Serve una connessione Wi-Fi o dati mobili." : "No permission required. A Wi-Fi or mobile data connection is needed."}</p>
        </div>
        <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
      </div>
      {ROWS.map(({ kind, icon: Icon, it: itT, en }) => {
        const [title, why] = it ? itT : en;
        const s = snap?.[kind];
        return (
          <div key={kind} className="flex items-start gap-3 rounded-lg border border-border p-3">
            <Icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-muted-foreground">{why}</p>
              {s === "denied" && (
                <p className="text-xs text-destructive mt-1">
                  {it ? "Bloccato: riattivalo dalle impostazioni del telefono o del browser." : "Blocked: turn it back on in your phone or browser settings."}
                </p>
              )}
            </div>
            {s === "granted" ? (
              <span className="flex items-center gap-1 text-xs text-green-500 shrink-0"><CheckCircle2 className="h-4 w-4" />{label(s)}</span>
            ) : s === "denied" ? (
              <Button size="sm" variant="outline" className="shrink-0 h-11" disabled={busy !== null} aria-label={`${it ? "Impostazioni" : "Settings"}: ${title}`} onClick={() => settings(kind)}>
                {busy === kind ? <Loader2 className="h-4 w-4 animate-spin" /> : it ? "Impostazioni" : "Settings"}
              </Button>
            ) : (
              <div className="flex flex-col gap-1 shrink-0">
                <Button size="sm" className="h-11" disabled={busy !== null || !snap} aria-label={`${it ? "Continua" : "Continue"}: ${title}`} onClick={() => ask(kind)}>
                  {busy === kind ? <Loader2 className="h-4 w-4 animate-spin" /> : it ? "Continua" : "Continue"}
                </Button>
                {feedback && <Button size="sm" variant="outline" className="h-11" disabled={busy !== null} aria-label={`${it ? "Impostazioni" : "Settings"}: ${title}`} onClick={() => settings(kind)}>{it ? "Impostazioni" : "Settings"}</Button>}
              </div>
            )}
          </div>
        );
      })}
      {feedback && <p role="status" className="text-sm rounded-lg border border-border p-3">{feedback}</p>}
    </div>
  );
}
