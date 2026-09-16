import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ success: false, error: "Auth required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: u, error: aErr } = await sb.auth.getUser(authHeader.replace("Bearer ", ""));
    if (aErr || !u?.user) {
      return new Response(JSON.stringify({ success: false, error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get('APITUBE_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'APITUBE_API_KEY not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { endpoint, params } = await req.json();

    // Build query string from params
    const queryParams = new URLSearchParams();
    queryParams.set('api_key', apiKey);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.set(key, String(value));
        }
      }
    }

    // APITube plan allows max 10 results per page — clamp any caller value
    const MAX_PER_PAGE = 10;
    const requested = Number(queryParams.get('per_page') ?? MAX_PER_PAGE);
    const perPage = Number.isFinite(requested) && requested > 0
      ? Math.min(Math.floor(requested), MAX_PER_PAGE)
      : MAX_PER_PAGE;
    queryParams.set('per_page', String(perPage));


    // Supported endpoints
    const validEndpoints = ['everything', 'top-headlines'];
    const ep = validEndpoints.includes(endpoint) ? endpoint : 'everything';

    const url = `https://api.apitube.io/v1/news/${ep}?${queryParams.toString()}`;
    console.log('Fetching news from:', url.replace(apiKey, '***'));

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('APITube error:', data);
      return new Response(
        JSON.stringify({ success: false, error: data.error || `Request failed: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, ...data }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('News feed error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
