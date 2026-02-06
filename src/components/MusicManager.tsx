import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Music, Plus, Trash2, Upload, Link, ListMusic, Loader2 } from "lucide-react";

interface MusicTrack {
  id: string;
  title: string;
  artist: string | null;
  album: string | null;
  genre: string | null;
  source: string | null;
  source_url: string | null;
}

type TabMode = "manual" | "link" | "file";

const MusicManager = () => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<TabMode>("manual");
  const [newTrack, setNewTrack] = useState({ title: "", artist: "", album: "", genre: "" });
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchTracks();
  }, []);

  const fetchTracks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("music_preferences")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTracks(data || []);
    } catch (error) {
      console.error("Error fetching music:", error);
    } finally {
      setLoading(false);
    }
  };

  const addTrack = async () => {
    if (!newTrack.title.trim()) {
      toast.error("Inserisci almeno il titolo del brano");
      return;
    }

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error } = await supabase.from("music_preferences").insert({
        user_id: user.id,
        title: newTrack.title.trim(),
        artist: newTrack.artist.trim() || null,
        album: newTrack.album.trim() || null,
        genre: newTrack.genre.trim() || null,
        source: "manual",
      });

      if (error) throw error;

      setNewTrack({ title: "", artist: "", album: "", genre: "" });
      toast.success("Brano aggiunto!");
      fetchTracks();
    } catch (error: any) {
      console.error(error);
      toast.error("Errore nell'aggiunta del brano");
    } finally {
      setSaving(false);
    }
  };

  const addLink = async () => {
    if (!linkUrl.trim()) {
      toast.error("Inserisci un link alla playlist");
      return;
    }

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Detect platform from URL
      let platform = "link";
      if (linkUrl.includes("spotify")) platform = "spotify";
      else if (linkUrl.includes("apple") || linkUrl.includes("music.apple")) platform = "apple_music";
      else if (linkUrl.includes("youtube") || linkUrl.includes("youtu.be")) platform = "youtube";
      else if (linkUrl.includes("deezer")) platform = "deezer";
      else if (linkUrl.includes("tidal")) platform = "tidal";

      const { error } = await supabase.from("music_preferences").insert({
        user_id: user.id,
        title: linkName.trim() || `Playlist ${platform}`,
        source: platform,
        source_url: linkUrl.trim(),
      });

      if (error) throw error;

      setLinkUrl("");
      setLinkName("");
      toast.success("Link playlist salvato!");
      fetchTracks();
    } catch (error: any) {
      console.error(error);
      toast.error("Errore nel salvataggio del link");
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const text = await file.text();
      const lines = text.split("\n").filter(l => l.trim() && !l.startsWith("#"));

      let parsed: { title: string; artist: string }[] = [];

      if (file.name.endsWith(".csv")) {
        // CSV: expect "title,artist" or "title,artist,album"
        parsed = lines.map(line => {
          const parts = line.split(",").map(s => s.trim().replace(/^"|"$/g, ""));
          return { title: parts[0] || "", artist: parts[1] || "" };
        }).filter(t => t.title);
      } else {
        // .m3u / .m3u8 / plain text: each line is a track name
        parsed = lines.map(line => {
          // Try "Artist - Title" format
          const dashIdx = line.indexOf(" - ");
          if (dashIdx > 0) {
            return { title: line.slice(dashIdx + 3).trim(), artist: line.slice(0, dashIdx).trim() };
          }
          return { title: line.trim(), artist: "" };
        }).filter(t => t.title);
      }

      if (parsed.length === 0) {
        toast.error("Nessun brano trovato nel file");
        return;
      }

      const inserts = parsed.map(t => ({
        user_id: user.id,
        title: t.title,
        artist: t.artist || null,
        source: "file",
      }));

      const { error } = await supabase.from("music_preferences").insert(inserts);
      if (error) throw error;

      toast.success(`${parsed.length} brani importati!`);
      fetchTracks();
    } catch (error: any) {
      console.error(error);
      toast.error("Errore nell'importazione del file");
    } finally {
      setSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const deleteTrack = async (id: string) => {
    try {
      const { error } = await supabase.from("music_preferences").delete().eq("id", id);
      if (error) throw error;
      setTracks(tracks.filter(t => t.id !== id));
      toast.success("Brano rimosso");
    } catch (error) {
      toast.error("Errore nella rimozione");
    }
  };

  const getPlatformEmoji = (source: string | null) => {
    switch (source) {
      case "spotify": return "🟢";
      case "apple_music": return "🍎";
      case "youtube": return "🔴";
      case "deezer": return "💜";
      case "tidal": return "🌊";
      case "file": return "📄";
      default: return "🎵";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Music className="h-5 w-5 text-primary" />
          I Miei Gusti Musicali
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Condividi la tua musica preferita per far conoscere meglio il tuo Gemello
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          onClick={() => setMode("manual")}
          className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            mode === "manual" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          }`}
        >
          <Plus className="h-3.5 w-3.5" /> Manuale
        </button>
        <button
          onClick={() => setMode("link")}
          className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            mode === "link" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          }`}
        >
          <Link className="h-3.5 w-3.5" /> Link Playlist
        </button>
        <button
          onClick={() => setMode("file")}
          className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            mode === "file" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          }`}
        >
          <Upload className="h-3.5 w-3.5" /> Importa File
        </button>
      </div>

      {/* Manual Entry */}
      {mode === "manual" && (
        <div className="space-y-3 p-4 rounded-lg bg-secondary/30 border border-border">
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Titolo brano *"
              value={newTrack.title}
              onChange={(e) => setNewTrack({ ...newTrack, title: e.target.value })}
            />
            <Input
              placeholder="Artista"
              value={newTrack.artist}
              onChange={(e) => setNewTrack({ ...newTrack, artist: e.target.value })}
            />
            <Input
              placeholder="Album"
              value={newTrack.album}
              onChange={(e) => setNewTrack({ ...newTrack, album: e.target.value })}
            />
            <Input
              placeholder="Genere"
              value={newTrack.genre}
              onChange={(e) => setNewTrack({ ...newTrack, genre: e.target.value })}
            />
          </div>
          <Button onClick={addTrack} disabled={saving} size="sm" variant="glow">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Aggiungi Brano
          </Button>
        </div>
      )}

      {/* Link Paste */}
      {mode === "link" && (
        <div className="space-y-3 p-4 rounded-lg bg-secondary/30 border border-border">
          <p className="text-xs text-muted-foreground">
            Incolla un link da Spotify, Apple Music, YouTube Music, Deezer o Tidal
          </p>
          <Input
            placeholder="Nome della playlist (es. Relax, Allenamento...)"
            value={linkName}
            onChange={(e) => setLinkName(e.target.value)}
          />
          <div className="flex gap-2">
            <Input
              placeholder="https://open.spotify.com/playlist/..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="flex-1"
            />
            <Button onClick={addLink} disabled={saving} size="sm" variant="glow">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link className="h-4 w-4" />}
              Salva
            </Button>
          </div>
        </div>
      )}

      {/* File Upload */}
      {mode === "file" && (
        <div className="space-y-3 p-4 rounded-lg bg-secondary/30 border border-border">
          <p className="text-xs text-muted-foreground">
            Carica un file <strong>.csv</strong> (titolo,artista) oppure <strong>.m3u</strong> / <strong>.txt</strong> (un brano per riga, formato "Artista - Titolo")
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.m3u,.m3u8,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={saving}
            variant="glow"
            size="sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Scegli File
          </Button>
        </div>
      )}

      {/* Track List */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ListMusic className="h-4 w-4" />
          {tracks.length} {tracks.length === 1 ? "brano" : "brani"} salvati
        </div>

        {tracks.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">
            Nessun brano ancora. Aggiungi la tua musica preferita!
          </p>
        ) : (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors group"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-lg">{getPlatformEmoji(track.source)}</span>
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">
                      {track.title}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {[track.artist, track.album, track.genre].filter(Boolean).join(" • ") || 
                        (track.source_url ? track.source_url : "")}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteTrack(track.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity h-7 w-7 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MusicManager;
