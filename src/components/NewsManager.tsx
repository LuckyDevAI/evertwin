import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Newspaper, Search, RefreshCw, ExternalLink, Clock, Globe, ChevronLeft, ChevronRight,
  TrendingUp, Briefcase, Cpu, Heart, Dumbbell, Film, FlaskConical, Landmark
} from "lucide-react";

interface Article {
  title?: string;
  description?: string;
  url?: string;
  source?: { domain?: string; url?: string };
  published_at?: string;
  image_url?: string;
  categories?: { name?: string }[];
}

const CATEGORIES = [
  { id: "all", label: "Tutte", icon: Newspaper },
  { id: "business", label: "Economia", icon: Briefcase },
  { id: "technology", label: "Tecnologia", icon: Cpu },
  { id: "health", label: "Salute", icon: Heart },
  { id: "sports", label: "Sport", icon: Dumbbell },
  { id: "entertainment", label: "Spettacolo", icon: Film },
  { id: "science", label: "Scienza", icon: FlaskConical },
  { id: "politics", label: "Politica", icon: Landmark },
  { id: "trending", label: "Tendenze", icon: TrendingUp },
];

const NewsManager = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchNews = useCallback(async (pageNum = 1, reset = true) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        per_page: 20,
        page: pageNum,
        language: "it",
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
          endpoint = "category";
          params.category_id = category;
        }
      }

      const { data, error } = await supabase.functions.invoke("news-feed", {
        body: { endpoint, params },
      });

      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Errore nel caricamento");
      }

      const results = data.results || [];
      if (reset) {
        setArticles(results);
      } else {
        setArticles(prev => [...prev, ...results]);
      }
      setHasMore(results.length >= 20);
      setPage(pageNum);
    } catch (err: any) {
      console.error("News fetch error:", err);
      toast.error(err.message || "Impossibile caricare le notizie");
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    fetchNews(1, true);
  }, [category]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchNews(1, true);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      return new Intl.DateTimeFormat("it-IT", {
        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
      }).format(new Date(dateStr));
    } catch {
      return "";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Newspaper className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-display font-bold">Notizie</h2>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto h-8 w-8"
          onClick={() => fetchNews(1, true)}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cerca notizie..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Button type="submit" size="sm" disabled={loading}>
          Cerca
        </Button>
      </form>

      {/* Categories */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                category === cat.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              <Icon className="h-3 w-3" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Articles */}
      <div className="space-y-3">
        {loading && articles.length === 0
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-3 p-3 rounded-lg border border-border">
                <Skeleton className="w-20 h-20 rounded-md flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))
          : articles.length === 0 && !loading ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Nessuna notizia trovata. Prova una ricerca diversa.
              </div>
            )
          : articles.map((article, i) => (
              <a
                key={i}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 transition-all group"
              >
                {article.image_url && (
                  <img
                    src={article.image_url}
                    alt=""
                    className="w-20 h-20 rounded-md object-cover flex-shrink-0 bg-muted"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className="text-sm font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                    {article.title}
                    <ExternalLink className="inline h-3 w-3 ml-1 opacity-0 group-hover:opacity-60 transition-opacity" />
                  </h3>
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
                    {article.published_at && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {formatDate(article.published_at)}
                      </span>
                    )}
                  </div>
                </div>
              </a>
            ))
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
          <span className="text-sm text-muted-foreground">Pagina {page}</span>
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
