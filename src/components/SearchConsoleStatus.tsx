import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2, RefreshCw, Search } from "lucide-react";

const DOMAIN = "gemellodigitale.io";

type Status = "loading" | "verified" | "not_verified" | "error";

interface DnsAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

const SearchConsoleStatus = () => {
  const [status, setStatus] = useState<Status>("loading");
  const [tokens, setTokens] = useState<string[]>([]);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const check = async () => {
    setStatus("loading");
    try {
      const res = await fetch(
        `https://dns.google/resolve?name=${DOMAIN}&type=TXT`,
        { headers: { Accept: "application/dns-json" } },
      );
      const json = await res.json();
      const answers: DnsAnswer[] = json.Answer || [];
      const found = answers
        .map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s+"/g, ""))
        .filter((d) => d.startsWith("google-site-verification="));
      setTokens(found);
      setStatus(found.length > 0 ? "verified" : "not_verified");
      setCheckedAt(new Date());
    } catch (e) {
      console.error("DNS lookup failed", e);
      setStatus("error");
      setCheckedAt(new Date());
    }
  };

  useEffect(() => {
    check();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Search className="h-5 w-5" /> Google Search Console
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Dominio:</span>
            <code className="text-sm font-mono">{DOMAIN}</code>
          </div>
          {status === "loading" && (
            <Badge variant="secondary" className="gap-1">
              <Loader2 className="h-3 w-3 animate-spin" /> Verifica...
            </Badge>
          )}
          {status === "verified" && (
            <Badge className="gap-1 bg-green-500/20 text-green-500 border-green-500/40">
              <CheckCircle2 className="h-3 w-3" /> Verificato
            </Badge>
          )}
          {status === "not_verified" && (
            <Badge variant="destructive" className="gap-1">
              <XCircle className="h-3 w-3" /> Non verificato
            </Badge>
          )}
          {status === "error" && (
            <Badge variant="destructive" className="gap-1">
              <XCircle className="h-3 w-3" /> Errore DNS
            </Badge>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Controllo automatico dei record TXT <code>google-site-verification</code> via Google
          Public DNS. La verifica DNS è il segnale che Search Console utilizza per confermare la
          proprietà del dominio.
        </p>

        {tokens.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold">Token rilevati ({tokens.length}):</p>
            {tokens.map((t, i) => (
              <code
                key={i}
                className="block text-[10px] font-mono bg-muted/50 px-2 py-1 rounded break-all"
              >
                {t}
              </code>
            ))}
          </div>
        )}

        {status === "not_verified" && (
          <p className="text-xs text-amber-500">
            Nessun record <code>google-site-verification</code> trovato. Aggiungi il TXT fornito
            da Search Console al DNS del dominio e clicca Aggiorna.
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-muted-foreground">
            {checkedAt ? `Ultimo check: ${checkedAt.toLocaleTimeString("it-IT")}` : ""}
          </span>
          <Button size="sm" variant="outline" onClick={check} disabled={status === "loading"}>
            <RefreshCw className={`h-3 w-3 mr-1 ${status === "loading" ? "animate-spin" : ""}`} />
            Aggiorna
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SearchConsoleStatus;
