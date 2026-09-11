import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const QUERY_MAP: Record<string, string> = {
  musica: "music video",
  film: "movie trailer",
  televisione: "tv show opening",
  pubblicita: "vintage commercial",
  videogiochi: "retro gameplay",
  sport: "historic sports moment",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const apiKey = Deno.env.get("YOUTUBE_API_KEY");
    if (!apiKey) return json({ error: "YOUTUBE_API_KEY non configurata" }, 500);

    const { year, category, maxResults } = await req.json();
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1900 || y > new Date().getFullYear()) {
      return json({ error: "Anno non valido" }, 400);
    }
    const cat = typeof category === "string" ? category : "";
    if (!QUERY_MAP[cat]) return json({ error: "Categoria non valida" }, 400);

    const limit = Math.min(Math.max(Number(maxResults) || 6, 1), 12);
    const query = `${QUERY_MAP[cat]} ${y}`;
    const url =
      `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=${limit}` +
      `&q=${encodeURIComponent(query)}&type=video&videoEmbeddable=true&key=${apiKey}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      console.error("YouTube API error:", data?.error?.message ?? res.status);
      return json({ error: data?.error?.message ?? "Errore YouTube" }, 502);
    }

    const items = (data.items ?? []).map((it: any) => ({
      id: it.id?.videoId,
      title: it.snippet?.title,
      channel: it.snippet?.channelTitle,
      thumbnail: it.snippet?.thumbnails?.medium?.url,
      publishedAt: it.snippet?.publishedAt,
    })).filter((v: any) => v.id);

    return json({ query, items });
  } catch (e) {
    console.error("youtube-search error:", e);
    return json({ error: "Errore di connessione" }, 500);
  }
});
