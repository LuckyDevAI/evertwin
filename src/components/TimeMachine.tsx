import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, History, Play } from "lucide-react";
import { toast } from "sonner";

type Video = {
  id: string;
  title: string;
  channel?: string;
  thumbnail?: string;
};

const CATEGORIES = [
  { id: "musica", label: "Musica", emoji: "🎵" },
  { id: "film", label: "Film", emoji: "🎬" },
  { id: "televisione", label: "TV", emoji: "📺" },
  { id: "pubblicita", label: "Pubblicità", emoji: "📼" },
  { id: "videogiochi", label: "Videogiochi", emoji: "🕹️" },
  { id: "sport", label: "Sport", emoji: "🏆" },
];

const LANGUAGES = [
  { id: "it", label: "Italiano", flag: "🇮🇹" },
  { id: "en", label: "Inglese", flag: "🇬🇧" },
  { id: "us", label: "U.S.A.", flag: "🇺🇸" },
  { id: "es", label: "Spagnolo", flag: "🇪🇸" },
  { id: "fr", label: "Francese", flag: "🇫🇷" },
  { id: "de", label: "Tedesco", flag: "🇩🇪" },
];

const CURRENT_YEAR = new Date().getFullYear();

const TimeMachine = () => {
  const [year, setYear] = useState<number>(1985);
  const [category, setCategory] = useState<string>("musica");
  const [lang, setLang] = useState<string>("it");
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<Video[]>([]);
  const [selected, setSelected] = useState<Video | null>(null);

  const langEnabled = category !== "musica";

  const travel = async () => {
    setLoading(true);
    setSelected(null);
    try {
      const { data, error } = await supabase.functions.invoke("youtube-search", {
        body: { year, category, maxResults: 6, lang: langEnabled ? lang : undefined },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const items: Video[] = (data as any)?.items ?? [];
      setVideos(items);
      setSelected(items[0] ?? null);
      if (items.length === 0) toast.info("Nessun ricordo trovato per questo anno.");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Impossibile viaggiare nel tempo adesso.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-display font-bold flex items-center justify-center gap-2">
          <History className="h-5 w-5 text-primary" /> Time Machine
        </h2>
        <p className="text-xs text-muted-foreground">
          Scegli un anno e rivivi musica, film, TV, spot, giochi e sport di allora.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-secondary/20 p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Anno</span>
            <Input
              type="number"
              value={year}
              min={1900}
              max={CURRENT_YEAR}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-24 h-8 text-center font-display font-bold"
            />
          </div>
          <input
            type="range"
            min={1900}
            max={CURRENT_YEAR}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full accent-primary"
            aria-label="Seleziona anno"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`rounded-xl px-2 py-3 text-xs font-semibold border transition-colors ${
                category === c.id
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-background/40 text-muted-foreground hover:bg-secondary"
              }`}
            >
              <span className="block text-lg leading-none mb-1">{c.emoji}</span>
              {c.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <span className="text-sm text-muted-foreground">
            Lingua {!langEnabled && <span className="text-xs">(non applicabile alla musica)</span>}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                disabled={!langEnabled}
                className={`rounded-xl px-2 py-2 text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                  langEnabled && lang === l.id
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-background/40 text-muted-foreground hover:bg-secondary"
                } ${!langEnabled ? "opacity-40 cursor-not-allowed" : ""}`}
              >
                <span className="text-base leading-none">{l.flag}</span>
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={travel} disabled={loading} variant="glow" className="w-full">
          {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
          Viaggia nel {year}
        </Button>
      </div>

      {selected && (
        <div className="rounded-2xl overflow-hidden border border-border bg-background/40">
          <div className="aspect-video w-full">
            <iframe
              key={selected.id}
              src={`https://www.youtube.com/embed/${selected.id}`}
              title={selected.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
          <p className="p-3 text-sm font-semibold">{selected.title}</p>
        </div>
      )}

      {videos.length > 1 && (
        <div className="space-y-2">
          {videos.map((v) => (
            <button
              key={v.id}
              onClick={() => setSelected(v)}
              className={`w-full flex items-center gap-3 rounded-xl border p-2 text-left transition-colors ${
                selected?.id === v.id ? "border-primary bg-primary/10" : "border-border hover:bg-secondary"
              }`}
            >
              {v.thumbnail && (
                <img src={v.thumbnail} alt={v.title} loading="lazy" className="w-20 h-12 object-cover rounded-lg" />
              )}
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-semibold line-clamp-2">{v.title}</span>
                {v.channel && <span className="block text-[11px] text-muted-foreground">{v.channel}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TimeMachine;
