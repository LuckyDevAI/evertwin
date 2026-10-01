import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Mic, Loader2 } from "lucide-react";

interface Row { function_name: string; kind: string; characters: number; success: boolean; created_at: string }

const AdminElevenLabsUsage = () => {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    (supabase as any)
      .from("elevenlabs_usage")
      .select("function_name, kind, characters, success, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000)
      .then(({ data }: { data: Row[] | null }) => setRows(data ?? []));
  }, []);

  if (!rows) return <Card><CardContent className="p-6"><Loader2 className="h-5 w-5 animate-spin" /></CardContent></Card>;

  const today = new Date().toDateString();
  const ok = rows.filter(r => r.success);
  const chars = ok.reduce((s, r) => s + (r.characters || 0), 0);
  const charsToday = ok.filter(r => new Date(r.created_at).toDateString() === today).reduce((s, r) => s + r.characters, 0);
  const clones = ok.filter(r => r.kind === "clone").length;
  const errors = rows.length - ok.length;
  const byFn: Record<string, number> = {};
  ok.forEach(r => { byFn[r.function_name] = (byFn[r.function_name] || 0) + 1; });

  const stats = [
    ["Caratteri (30 gg)", chars.toLocaleString("it-IT")],
    ["Caratteri oggi", charsToday.toLocaleString("it-IT")],
    ["Chiamate riuscite", ok.length],
    ["Clonazioni voce", clones],
    ["Errori", errors],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2"><Mic className="h-5 w-5" /> Uso ElevenLabs</CardTitle>
        <CardDescription>Ultimi 30 giorni. Il dato ufficiale dei crediti resta nel pannello ElevenLabs.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {stats.map(([l, v]) => (
            <div key={l as string} className="rounded-xl border border-border p-3">
              <div className="text-xs text-muted-foreground">{l}</div>
              <div className="text-2xl font-bold">{v}</div>
            </div>
          ))}
        </div>
        {Object.keys(byFn).length > 0 && (
          <div className="text-sm text-muted-foreground">
            {Object.entries(byFn).map(([f, n]) => <span key={f} className="mr-4">{f}: <b className="text-foreground">{n}</b></span>)}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminElevenLabsUsage;
