import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, Trash2, ExternalLink, Brain, Lock, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ExternalMemory {
  id: string;
  supermemory_id: string;
  source_url: string | null;
  platform: string | null;
  title: string | null;
  summary: string | null;
  tags: string[] | null;
  size_bytes: number | null;
  created_at: string;
}

interface SearchResult {
  id?: string;
  content?: string;
  score?: number;
  metadata?: Record<string, unknown>;
}

const PLATFORMS = ["instagram", "facebook", "x", "tiktok", "linkedin", "youtube", "web"];

const SupermemoryManager = () => {
  const [memories, setMemories] = useState<ExternalMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [credUser, setCredUser] = useState("");
  const [credPass, setCredPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showCreds, setShowCreds] = useState(false);

  const credKey = (p: string) => `teramemory_cred_${p}`;

  // Load saved credentials when platform changes (sessionStorage only — cleared on tab close)
  useEffect(() => {
    try {
      // Migrate away from any legacy localStorage value
      const legacy = localStorage.getItem(credKey(platform));
      if (legacy) localStorage.removeItem(credKey(platform));
      const raw = sessionStorage.getItem(credKey(platform));
      if (raw) {
        const { u, p } = JSON.parse(raw);
        setCredUser(u ?? "");
        setCredPass(p ?? "");
      } else {
        setCredUser("");
        setCredPass("");
      }
    } catch {
      setCredUser("");
      setCredPass("");
    }
  }, [platform]);

  const saveCreds = () => {
    if (!credUser && !credPass) {
      sessionStorage.removeItem(credKey(platform));
      toast.success("Credenziali rimosse");
      return;
    }
    sessionStorage.setItem(credKey(platform), JSON.stringify({ u: credUser, p: credPass }));
    toast.success(`Credenziali ${platform} salvate per questa sessione`);
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("external_memories")
      .select("*")
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setMemories((data as ExternalMemory[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleIngest = async () => {
    if (!url && !content) {
      toast.error("Inserisci un URL o un testo");
      return;
    }
    setIngesting(true);
    try {
      // Read fresh creds for the platform (session-only)
      let creds: { username?: string; password?: string } | undefined;
      try {
        const raw = sessionStorage.getItem(credKey(platform));
        if (raw) {
          const { u, p } = JSON.parse(raw);
          if (u || p) creds = { username: u, password: p };
        }
      } catch { /* ignore */ }

      const invokeIngest = (extraCreds?: { username: string; password: string }) =>
        supabase.functions.invoke("supermemory-ingest", {
          body: {
            url: url || undefined,
            content: content || undefined,
            platform,
            privacy_tier: "training",
            metadata: extraCreds || creds ? { credentials: extraCreds ?? creds } : undefined,
          },
        });

      let { data, error } = await invokeIngest();
      const errMsg = (error as { message?: string } | null)?.message || data?.error || "";

      // If the server signals that credentials are required, prompt the user inline
      if (errMsg && /credenzial|credential|auth required|login required|401|unauthorized|private/i.test(errMsg)) {
        const u = window.prompt(`TeraMemory richiede le credenziali per ${platform}.\nNome utente / email:`, credUser);
        if (!u) throw new Error(errMsg);
        const p = window.prompt(`Password per ${platform}:`, credPass);
        if (!p) throw new Error(errMsg);
        // persist for this session only and retry
        sessionStorage.setItem(credKey(platform), JSON.stringify({ u, p }));
        setCredUser(u);
        setCredPass(p);
        ({ data, error } = await invokeIngest({ username: u, password: p }));
      }

      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Ricordo salvato su TeraMemory");
      setUrl("");
      setContent("");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore");
    } finally {
      setIngesting(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke("supermemory-search", {
        body: { query: searchQuery, limit: 5 },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setSearchResults(data.results ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore");
    } finally {
      setSearching(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.functions.invoke("supermemory-delete", {
        body: { memory_id: id },
      });
      if (error) throw error;
      toast.success("Ricordo eliminato");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore");
    }
  };

  const totalSize = memories.reduce((acc, m) => acc + (m.size_bytes ?? 0), 0);
  const fmtSize = (b: number) =>
    b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(2)} MB`;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-display font-bold">Memoria Estesa (TeraMemory)</h2>
      </div>
      <p className="text-xs text-muted-foreground">
        Indicizza post social lunghi senza occupare spazio: il contenuto vive su TeraMemory, qui salviamo solo il link.
        Solo contenuti <strong>Training</strong>.
      </p>

      {/* Ingest */}
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Plus className="h-4 w-4" /> Aggiungi ricordo
        </h3>
        <Input placeholder="URL del post (https://…)" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Textarea
          placeholder="Oppure incolla il testo del post"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
        />
        <div className="flex gap-2 items-center">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="bg-background border border-border rounded-md px-3 py-2 text-sm"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <Button onClick={handleIngest} disabled={ingesting} className="flex-1">
            {ingesting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salva su TeraMemory"}
          </Button>
        </div>

        {/* Credenziali social (opzionali) */}
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setShowCreds((v) => !v)}
            className="text-xs flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Lock className="h-3 w-3" />
            Credenziali {platform} {credUser ? "(salvate)" : "(opzionali)"}
            <span className="ml-1">{showCreds ? "▾" : "▸"}</span>
          </button>
          {showCreds && (
            <div className="mt-2 space-y-2">
              <p className="text-[10px] text-muted-foreground">
                Necessarie solo se TeraMemory richiede l'accesso al tuo account social per leggere contenuti privati.
                Salvate solo su questo dispositivo.
              </p>
              <Input
                placeholder="Nome utente / email"
                value={credUser}
                onChange={(e) => setCredUser(e.target.value)}
                autoComplete="off"
              />
              <div className="flex gap-2">
                <Input
                  type={showPass ? "text" : "password"}
                  placeholder="Password"
                  value={credPass}
                  onChange={(e) => setCredPass(e.target.value)}
                  autoComplete="off"
                />
                <Button type="button" variant="outline" size="icon" onClick={() => setShowPass((v) => !v)}>
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={saveCreds}>
                Salva credenziali {platform}
              </Button>
            </div>
          )}
        </div>
      </Card>


      {/* Search */}
      <Card className="p-4 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Search className="h-4 w-4" /> Cerca nella TeraMemory
        </h3>
        <div className="flex gap-2">
          <Input
            placeholder="Es. cosa ho postato sulle vacanze?"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <Button onClick={handleSearch} disabled={searching}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cerca"}
          </Button>
        </div>
        {searchResults.length > 0 && (
          <div className="space-y-2 mt-2">
            {searchResults.map((r, i) => (
              <div key={i} className="border border-border rounded-md p-2 text-xs">
                <div className="text-muted-foreground line-clamp-3">{r.content}</div>
                {r.score !== undefined && (
                  <Badge variant="outline" className="mt-1">
                    score {r.score.toFixed(2)}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* List */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">I miei ricordi ({memories.length})</h3>
          <span className="text-xs text-muted-foreground">Indicizzati: {fmtSize(totalSize)}</span>
        </div>
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin mx-auto" />
        ) : memories.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">Nessun ricordo indicizzato.</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-auto">
            {memories.map((m) => (
              <div key={m.id} className="border border-border rounded-md p-3 flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {m.platform && (
                      <Badge variant="secondary" className="text-[10px]">
                        {m.platform}
                      </Badge>
                    )}
                    {m.size_bytes !== null && (
                      <span className="text-[10px] text-muted-foreground">{fmtSize(m.size_bytes)}</span>
                    )}
                  </div>
                  <p className="text-xs mt-1 line-clamp-2">{m.summary ?? "(nessun sommario)"}</p>
                  {m.source_url && (
                    <a
                      href={m.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-primary inline-flex items-center gap-1 mt-1"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Apri originale
                    </a>
                  )}
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(m.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default SupermemoryManager;
