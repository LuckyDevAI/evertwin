// Ricerca prodotti del supermercato per nome o categoria (Open Food Facts, Italia).
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "Richiesta non valida" }, 400); }
  const q = typeof body.q === "string" ? body.q.replace(/["\\]/g, " ").trim().slice(0, 80) : "";
  const cat = typeof body.category === "string" && /^[a-z-]{2,40}$/.test(body.category) ? body.category : "";
  if (!q && !cat) return json({ hits: [] });

  // Testo libero e filtri vanno separati da spazio: "testo AND filtro" non trova nulla.
  const filters = [`countries_tags:"en:italy"`];
  if (cat) filters.unshift(`categories_tags:"en:${cat}"`);
  const url = new URL("https://search.openfoodfacts.org/search");
  url.searchParams.set("q", `${q ? q + " " : ""}${filters.join(" AND ")}`);
  url.searchParams.set("page_size", "20");
  url.searchParams.set("langs", "it");
  url.searchParams.set("fields", "code,product_name,product_name_it,brands,image_front_small_url");

  const res = await fetch(url, { headers: { "User-Agent": "GemelloDigitale/1.0 (info@mailcripty.com)" } });
  if (!res.ok) return json({ error: "Ricerca non disponibile, riprova." }, res.status === 429 ? 429 : 502);
  const j = await res.json();
  const hits = (j.hits || []).map((x: Record<string, unknown>) => ({
    code: String(x.code || ""),
    name: String(x.product_name_it || x.product_name || ""),
    brand: Array.isArray(x.brands) ? String(x.brands[0] || "") : String(x.brands || "").split(",")[0],
    imageUrl: (x.image_front_small_url as string) || null,
  })).filter((h: { name: string; code: string }) => h.name && h.code);
  return json({ hits });
});
