import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLanguage } from "@/hooks/useLanguage";
import {
  Search, RefreshCw, ExternalLink, Clock, Globe, ChevronLeft, ChevronRight,
  TrendingUp, Briefcase, Cpu, Heart, Dumbbell, Film, FlaskConical, Landmark,
  Zap, AlertTriangle, Radio, Bell
} from "lucide-react";

import GlobeAlertMonitor from "./GlobeAlertMonitor";

interface Article {
  title?: string;
  description?: string;
  url?: string;
  source?: { domain?: string; url?: string };
  published_at?: string;
  image_url?: string;
  categories?: { name?: string }[];
  language?: string;
}

const CATEGORIES = [
  { id: "all", label: "Live Feed", icon: Radio },
  { id: "trending", label: "Breaking", icon: Zap },
  { id: "business", label: "Economia", icon: Briefcase },
  { id: "technology", label: "Tech", icon: Cpu },
  { id: "health", label: "Salute", icon: Heart },
  { id: "sports", label: "Sport", icon: Dumbbell },
  { id: "entertainment", label: "Show", icon: Film },
  { id: "science", label: "Scienza", icon: FlaskConical },
  { id: "politics", label: "Politica", icon: Landmark },
];

const AUTO_REFRESH_MS = 50 * 60_000; // 50 minuti: protegge la quota APITube
const newsCache = new Map<string, { at: number; results: Article[] }>();
const NEWS_PAGE_SIZE = 10;

const getTimeDiff = (dateStr?: string): string => {
  if (!dateStr) return "";
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "ora";
    if (mins < 60) return `${mins}m fa`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h fa`;
    const days = Math.floor(hrs / 24);
    return `${days}g fa`;
  } catch {
    return "";
  }
};

const getUrgencyLevel = (dateStr?: string): "live" | "recent" | "normal" => {
  if (!dateStr) return "normal";
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 15 * 60000) return "live";   // < 15 min
  if (diff < 2 * 3600000) return "recent"; // < 2h
  return "normal";
};

const prioritizeByLanguage = (articles: Article[], selectedLanguage: string): Article[] => {
  const preferred = selectedLanguage.toLowerCase().split("-")[0];
  const rank = (article: Article) => {
    const language = article.language?.toLowerCase().split("-")[0];
    if (language === preferred) return 0;
    if (language === "en") return preferred === "en" ? 0 : 1;
    return preferred === "en" ? 1 : 2;
  };

  return articles
    .map((article, index) => ({ article, index }))
    .sort((a, b) => rank(a.article) - rank(b.article) || a.index - b.index)
    .map(({ article }) => article);
};

const NewsManager = () => {
  const { currentLanguage } = useLanguage();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [newCount, setNewCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNews = useCallback(async (pageNum = 1, reset = true, silent = false, force = false) => {
    if (!silent) setLoading(true);
    try {
      const params: Record<string, string | number> = {
        per_page: NEWS_PAGE_SIZE,
        page: pageNum,
        sort_by: "published_at",
      };

      let endpoint = "everything";

      if (search.trim()) {
        params.title = search.trim();
      }

      if (category !== "all") {
        if (category === "trending") {
          params.sort_by = "relevance_score";
        } else {
          // APITube: categories are filters on /everything, not a separate endpoint
          params["category.name"] = category;
        }
      }

      const cacheKey = `${category}|${currentLanguage}|${search.trim()}|${pageNum}`;
      const cached = newsCache.get(cacheKey);
      let results: Article[];
      if (cached && !force && Date.now() - cached.at < AUTO_REFRESH_MS) {
        results = cached.results;
      } else {
        const { data, error } = await supabase.functions.invoke("news-feed", {
          body: { endpoint, params },
        });
        if (error || !data?.success) {
          if (!cached) throw new Error(data?.error || error?.message || "Errore nel caricamento");
          results = cached.results; // quota esaurita: mostra le ultime notizie salvate
        } else {
          results = prioritizeByLanguage(data.results || [], currentLanguage);
          newsCache.set(cacheKey, { at: Date.now(), results });
        }
      }

      if (silent && reset && articles.length > 0) {
        // Count genuinely new articles
        const existingUrls = new Set(articles.map(a => a.url));
        const fresh = results.filter((a: Article) => a.url && !existingUrls.has(a.url));
        if (fresh.length > 0) setNewCount(prev => prev + fresh.length);
      }

      if (reset) {
        setArticles(results);
      } else {
        setArticles(prev => [...prev, ...results]);
      }
      setHasMore(results.length >= NEWS_PAGE_SIZE);
      setPage(pageNum);
      setLastUpdate(new Date());
    } catch (err: any) {
      if (!silent) {
        console.error("News fetch error:", err);
        toast.info("Notizie momentaneamente non disponibili, riprova più tardi");
      }
    } finally {
      setLoading(false);
    }
  }, [search, category, articles, currentLanguage]);

  // Initial load
  useEffect(() => {
    fetchNews(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, currentLanguage]);

  // Auto-refresh
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (autoRefresh) {
      intervalRef.current = setInterval(() => {
        fetchNews(1, true, true);
      }, AUTO_REFRESH_MS);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, fetchNews]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setNewCount(0);
    fetchNews(1, true);
  };

  const handleManualRefresh = () => {
    setNewCount(0);
    fetchNews(1, true, false, true);
  };

  return (
    <div className="space-y-3 pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
      <GlobeAlertMonitor />
      {/* Header with LIVE indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Radio className="h-5 w-5 text-destructive" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-destructive animate-pulse" />
          </div>
          <h2 className="text-lg font-display font-bold tracking-tight">Globe Alert</h2>
          <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-4 animate-pulse font-mono uppercase tracking-wider">
            Live
          </Badge>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {newCount > 0 && (
            <Badge
              className="text-[10px] cursor-pointer bg-primary/20 text-primary border-primary/30 hover:bg-primary/30"
              onClick={handleManualRefresh}
            >
              +{newCount} nuovi
            </Badge>
          )}
          {lastUpdate && (
            <span className="text-[10px] text-muted-foreground hidden sm:inline">
              {lastUpdate.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setAutoRefresh(!autoRefresh)}
            title={autoRefresh ? "Auto-refresh attivo" : "Auto-refresh disattivato"}
          >
            <Bell className={`h-3.5 w-3.5 ${autoRefresh ? "text-primary" : "text-muted-foreground"}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleManualRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Live ticker bar */}
      <div className="relative overflow-hidden rounded-md bg-destructive/5 border border-destructive/20 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <Zap className="h-3 w-3 text-destructive flex-shrink-0" />
          <div className="overflow-hidden whitespace-nowrap">
            <div className="inline-flex gap-8 animate-marquee text-xs text-destructive/80 font-medium">
              {articles.slice(0, 5).map((a, i) => (
                <span key={i} className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  {a.title?.slice(0, 80)}{(a.title?.length ?? 0) > 80 ? "…" : ""}
                </span>
              ))}
              {articles.length === 0 && <span>Caricamento alert in corso...</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cerca alert..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 bg-secondary/50 border-border/50"
          />
        </div>
        <Button type="submit" size="sm" disabled={loading} variant="secondary">
          Cerca
        </Button>
      </form>

      {/* Category tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => { setCategory(cat.id); setNewCount(0); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-all ${
                category === cat.id
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                  : "bg-secondary/60 text-secondary-foreground hover:bg-secondary"
              }`}
            >
              <Icon className="h-3 w-3" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Alert Cards */}
      <div className="space-y-2">
        {loading && articles.length === 0
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-3 p-3 rounded-lg border border-border/50 bg-card/50">
                <Skeleton className="w-16 h-16 rounded-md flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))
          : articles.length === 0 && !loading ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                <Radio className="h-8 w-8 mx-auto mb-2 opacity-30" />
                Nessun alert trovato. Prova una ricerca diversa.
              </div>
            )
          : articles.map((article, i) => {
              const urgency = getUrgencyLevel(article.published_at);
              const timeDiff = getTimeDiff(article.published_at);

              return (
                <a
                  key={i}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex gap-3 p-3 rounded-lg border transition-all group ${
                    urgency === "live"
                      ? "border-destructive/30 bg-destructive/5 hover:bg-destructive/10 hover:border-destructive/50"
                      : urgency === "recent"
                      ? "border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/40"
                      : "border-border/50 bg-card/50 hover:bg-accent/50 hover:border-border"
                  }`}
                >
                  {article.image_url && (
                    <img
                      src={article.image_url}
                      alt=""
                      className="w-16 h-16 rounded-md object-cover flex-shrink-0 bg-muted"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start gap-1.5">
                      {urgency === "live" && (
                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5 flex-shrink-0 mt-0.5">
                          LIVE
                        </Badge>
                      )}
                      {urgency === "recent" && (
                        <Badge className="text-[9px] px-1 py-0 h-3.5 flex-shrink-0 mt-0.5 bg-primary/20 text-primary border-primary/30">
                          NEW
                        </Badge>
                      )}
                      <h3 className="text-sm font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                        {article.title}
                        <ExternalLink className="inline h-3 w-3 ml-1 opacity-0 group-hover:opacity-60 transition-opacity" />
                      </h3>
                    </div>
                    {article.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {article.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      {article.source?.domain && (
                        <span className="flex items-center gap-1">
                          <Globe className="h-2.5 w-2.5" />
                          {article.source.domain}
                        </span>
                      )}
                      {timeDiff && (
                        <span className={`flex items-center gap-1 ${urgency === "live" ? "text-destructive font-semibold" : ""}`}>
                          <Clock className="h-2.5 w-2.5" />
                          {timeDiff}
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              );
            })
        }
      </div>

      {/* Pagination */}
      {articles.length > 0 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => fetchNews(page - 1, true)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground font-mono">
            Pagina {page}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasMore || loading}
            onClick={() => fetchNews(page + 1, true)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default NewsManager;
