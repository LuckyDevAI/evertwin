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
        body: { year, category, maxResults: 10, lang: langEnabled ? lang : undefined },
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
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Anno</span>
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger className="h-9 w-full text-xs">
                <SelectValue placeholder="Anno" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: CURRENT_YEAR - 1900 + 1 }, (_, i) => CURRENT_YEAR - i).map((y) => (
                  <SelectItem key={y} value={String(y)} className="text-xs">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Tipo</span>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9 w-full text-xs">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    <span className="mr-1">{c.emoji}</span>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Lingua</span>
            <Select value={lang} onValueChange={setLang} disabled={!langEnabled}>
              <SelectTrigger className="h-9 w-full text-xs">
                <SelectValue placeholder="Lingua" />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.id} value={l.id} className="text-xs">
                    <span className="mr-1">{l.flag}</span>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {!langEnabled && (
          <p className="text-[10px] text-muted-foreground">La lingua non si applica alla categoria Musica.</p>
        )}

        <Button onClick={travel} disabled={loading} variant="glow" className="w-full">
          {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
          Viaggia nel {year}
        </Button>
      </div>

      {selected && (
        <div id="timemachine-player" className="rounded-2xl overflow-hidden border border-border bg-background/40 scroll-mt-4">
          <div className="aspect-video w-full">
            <iframe
              key={selected.id}
              src={`https://www.youtube.com/embed/${selected.id}?autoplay=1&playsinline=1&rel=0`}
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
              onClick={() => {
                setSelected(v);
                requestAnimationFrame(() =>
                  document.getElementById("timemachine-player")?.scrollIntoView({ behavior: "smooth", block: "start" })
                );
              }}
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
