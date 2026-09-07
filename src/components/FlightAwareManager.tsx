import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plane, Loader2, KeyRound, Trash2, PlaneTakeoff, PlaneLanding, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/flightaware`;

type Flight = {
  ident?: string;
  ident_iata?: string;
  operator?: string;
  status?: string;
  origin?: { code?: string; city?: string; name?: string } | null;
  destination?: { code?: string; city?: string; name?: string } | null;
  scheduled_out?: string | null;
  estimated_out?: string | null;
  actual_out?: string | null;
  scheduled_in?: string | null;
  estimated_in?: string | null;
  actual_in?: string | null;
  departure_delay?: number | null;
  arrival_delay?: number | null;
};

const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

const FlightAwareManager = () => {
  const { toast } = useToast();
  const [checking, setChecking] = useState(true);
  const [connected, setConnected] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);

  const [ident, setIdent] = useState("");
  const [airport, setAirport] = useState("");
  const [board, setBoard] = useState<"departures" | "arrivals">("departures");
  const [loading, setLoading] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);

  const call = useCallback(async (payload: Record<string, unknown>) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Devi essere connesso al tuo account.");
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error || "Errore di rete");
    return json;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await call({ action: "has_key" });
        setConnected(!!r.connected);
      } catch {
        setConnected(false);
      } finally {
        setChecking(false);
      }
    })();
  }, [call]);

  const saveKey = async () => {
    setSaving(true);
    try {
      await call({ action: "save_key", api_key: apiKey });
      setApiKey("");
      setConnected(true);
      toast({ title: "Chiave collegata", description: "FlightAware è pronto all'uso." });
    } catch (e) {
      toast({ title: "Errore", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const removeKey = async () => {
    try {
      await call({ action: "delete_key" });
      setConnected(false);
      setFlights([]);
      toast({ title: "Chiave rimossa" });
    } catch (e) {
      toast({ title: "Errore", description: (e as Error).message, variant: "destructive" });
    }
  };

  const searchFlight = async () => {
    if (!ident.trim()) return;
    setLoading(true);
    setFlights([]);
    try {
      const r = await call({ action: "flight_search", ident: ident.trim() });
      setFlights(r.flights ?? []);
      if (!r.flights?.length) toast({ title: "Nessun volo trovato" });
    } catch (e) {
      toast({ title: "Errore", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const searchBoard = async (type: "departures" | "arrivals") => {
    if (!airport.trim()) return;
    setBoard(type);
    setLoading(true);
    setFlights([]);
    try {
      const r = await call({ action: "airport_board", airport: airport.trim(), board: type });
      setFlights(r.flights ?? []);
      if (!r.flights?.length) toast({ title: "Nessun volo trovato" });
    } catch (e) {
      toast({ title: "Errore", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!connected) {
    return (
      <div className="space-y-5 max-w-xl mx-auto">
        <div className="text-center space-y-1">
          <Plane className="h-8 w-8 mx-auto text-primary" />
          <h2 className="text-lg font-display font-bold">FlightAware</h2>
          <p className="text-xs text-muted-foreground">
            Collega la tua chiave personale FlightAware AeroAPI per seguire i voli in tempo reale.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-3 text-sm">
          <p className="font-medium flex items-center gap-2"><KeyRound className="h-4 w-4 text-primary" /> Come ottenere la chiave</p>
          <ol className="list-decimal ml-5 space-y-1 text-muted-foreground text-xs">
            <li>Registrati su FlightAware AeroAPI (piano Starter gratuito, poche query al mese).</li>
            <li>Apri la sezione "API Keys" del tuo account.</li>
            <li>Copia la chiave e incollala qui sotto.</li>
          </ol>
          <a
            href="https://www.flightaware.com/aeroapi/portal/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary text-xs font-medium"
          >
            Apri FlightAware AeroAPI <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fa-key">Chiave AeroAPI</Label>
          <Input
            id="fa-key"
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Incolla qui la tua chiave"
          />
          <Button className="w-full" onClick={saveKey} disabled={saving || apiKey.trim().length < 10}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <KeyRound className="h-4 w-4 mr-2" />}
            Collega la chiave
          </Button>
          <p className="text-[11px] text-muted-foreground">
            La chiave viene salvata cifrata sul tuo account e usata solo dal server: resta disponibile su tutti i tuoi dispositivi.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold flex items-center justify-center gap-2">
          <Plane className="h-5 w-5 text-primary" /> FlightAware
        </h2>
        <p className="text-xs text-muted-foreground">Stato voli e tabelloni aeroporto</p>
      </div>

      <Tabs defaultValue="flight" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="flight" className="text-xs gap-1"><Plane className="h-3 w-3" /> Volo</TabsTrigger>
          <TabsTrigger value="airport" className="text-xs gap-1"><PlaneTakeoff className="h-3 w-3" /> Aeroporto</TabsTrigger>
        </TabsList>

        <TabsContent value="flight" className="mt-4 space-y-3">
          <div className="flex gap-2">
            <Input
              value={ident}
              onChange={(e) => setIdent(e.target.value.toUpperCase())}
              placeholder="Numero volo (es. AZ1234)"
              onKeyDown={(e) => e.key === "Enter" && searchFlight()}
            />
            <Button onClick={searchFlight} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cerca"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="airport" className="mt-4 space-y-3">
          <Input
            value={airport}
            onChange={(e) => setAirport(e.target.value.toUpperCase())}
            placeholder="Codice aeroporto (es. LIMC, FCO)"
          />
          <div className="grid grid-cols-2 gap-2">
            <Button variant={board === "departures" ? "default" : "outline"} onClick={() => searchBoard("departures")} disabled={loading} className="gap-1">
              <PlaneTakeoff className="h-4 w-4" /> Partenze
            </Button>
            <Button variant={board === "arrivals" ? "default" : "outline"} onClick={() => searchBoard("arrivals")} disabled={loading} className="gap-1">
              <PlaneLanding className="h-4 w-4" /> Arrivi
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {loading && (
        <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      )}

      <div className="space-y-3">
        {flights.map((f, i) => (
          <div key={`${f.ident ?? "f"}-${i}`} className="rounded-2xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{f.ident_iata || f.ident || "—"}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                {f.status || "—"}
              </span>
            </div>
            <div className="text-sm flex items-center justify-between gap-2">
              <div>
                <p className="font-medium">{f.origin?.code || "—"}</p>
                <p className="text-xs text-muted-foreground">{f.origin?.city || f.origin?.name || ""}</p>
              </div>
              <Plane className="h-4 w-4 text-primary shrink-0" />
              <div className="text-right">
                <p className="font-medium">{f.destination?.code || "—"}</p>
                <p className="text-xs text-muted-foreground">{f.destination?.city || f.destination?.name || ""}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <span>Partenza: {fmt(f.actual_out || f.estimated_out || f.scheduled_out)}</span>
              <span className="text-right">Arrivo: {fmt(f.actual_in || f.estimated_in || f.scheduled_in)}</span>
            </div>
            {(f.departure_delay || f.arrival_delay) ? (
              <p className="text-xs text-destructive">
                Ritardo: {Math.round(((f.arrival_delay || f.departure_delay) as number) / 60)} min
              </p>
            ) : null}
          </div>
        ))}
      </div>

      <Button variant="outline" onClick={removeKey} className="w-full gap-2 text-destructive">
        <Trash2 className="h-4 w-4" /> Scollega la chiave FlightAware
      </Button>
    </div>
  );
};

export default FlightAwareManager;
