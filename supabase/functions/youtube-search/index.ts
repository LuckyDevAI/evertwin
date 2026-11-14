import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

// Traduzioni delle query per lingua (la musica resta neutra)
const LANG_QUERY_MAP: Record<string, Record<string, string>> = {
  it: {
    film: "trailer film italiano",
    televisione: "sigla programma tv italiano",
    pubblicita: "carosello pubblicità italiana",
    videogiochi: "gameplay retro italiano",
    sport: "momento storico sport italiano",
  },
  en: {
    film: "movie trailer",
    televisione: "tv show opening",
    pubblicita: "vintage tv advert uk",
    videogiochi: "retro gameplay",
    sport: "historic sports moment",
  },
  us: {
    film: "movie trailer",
    televisione: "tv show intro",
    pubblicita: "vintage tv commercial usa",
    videogiochi: "retro gameplay",
    sport: "historic sports moment",
  },
  es: {
    film: "trailer pelicula español",
    televisione: "cabecera programa television española",
    pubblicita: "anuncio television español",
    videogiochi: "gameplay retro español",
    sport: "momento historico deporte español",
  },
  fr: {
    film: "bande annonce film français",
    televisione: "générique émission tv française",
    pubblicita: "publicité télé française",
    videogiochi: "gameplay rétro français",
    sport: "moment historique sport français",
  },
  de: {
    film: "film trailer deutsch",
    televisione: "tv sendung intro deutsch",
    pubblicita: "werbung deutsch klassiker",
    videogiochi: "retro gameplay deutsch",
    sport: "historischer sportmoment deutsch",
  },
};

const LANG_META: Record<string, { relevance: string; region: string }> = {
  it: { relevance: "it", region: "IT" },
  en: { relevance: "en", region: "GB" },
  us: { relevance: "en", region: "US" },
  es: { relevance: "es", region: "ES" },
  fr: { relevance: "fr", region: "FR" },
  de: { relevance: "de", region: "DE" },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Login richiesto" }, 401);
    const authClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: authData, error: authErr } = await authClient.auth.getUser(authHeader.slice(7));
    if (authErr || !authData?.user) return json({ error: "Login richiesto" }, 401);

    const apiKey = Deno.env.get("YOUTUBE_API_KEY");
    if (!apiKey) return json({ error: "YOUTUBE_API_KEY non configurata" }, 500);

    const { year, category, maxResults, lang } = await req.json();
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1900 || y > new Date().getFullYear()) {
      return json({ error: "Anno non valido" }, 400);
    }
    const cat = typeof category === "string" ? category : "";
    if (!QUERY_MAP[cat]) return json({ error: "Categoria non valida" }, 400);

    const limit = Math.min(Math.max(Number(maxResults) || 6, 1), 12);

    // Il filtro lingua non si applica alla musica
    const langKey = typeof lang === "string" && LANG_META[lang] ? lang : "";
    const useLang = langKey && cat !== "musica";

    const base = useLang
      ? (LANG_QUERY_MAP[langKey]?.[cat] ?? QUERY_MAP[cat])
      : QUERY_MAP[cat];
    const query = `${base} ${y}`;

    let url =
      `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=${limit}` +
      `&q=${encodeURIComponent(query)}&type=video&videoEmbeddable=true&key=${apiKey}`;
    if (useLang) {
      const meta = LANG_META[langKey];
      url += `&relevanceLanguage=${meta.relevance}&regionCode=${meta.region}`;
    }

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
