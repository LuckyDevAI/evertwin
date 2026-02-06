import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Input validation
function validateMessages(messages: unknown): messages is Array<{ role: string; content: string }> {
  if (!Array.isArray(messages)) return false;
  if (messages.length === 0 || messages.length > 50) return false;
  
  return messages.every(msg => 
    typeof msg === 'object' && 
    msg !== null &&
    typeof msg.role === 'string' &&
    ['user', 'assistant', 'system'].includes(msg.role) &&
    typeof msg.content === 'string' &&
    msg.content.length > 0 &&
    msg.content.length <= 4000
  );
}

function validateUUID(id: unknown): id is string {
  if (typeof id !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { messages, ownerId } = body;

    // Validate messages
    if (!validateMessages(messages)) {
      return new Response(
        JSON.stringify({ error: "Messaggi non validi: deve essere un array di 1-50 messaggi, ogni messaggio max 4000 caratteri" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate ownerId if provided
    if (ownerId !== undefined && ownerId !== null && !validateUUID(ownerId)) {
      return new Response(
        JSON.stringify({ error: "ownerId non valido: deve essere un UUID" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY non configurata");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Determine whose twin we're talking to (owner or heir viewing)
    let targetUserId = ownerId;
    let userName = "amico";
    let isOwner = true;
    let authenticatedUserId: string | null = null;
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      
      if (user) {
        authenticatedUserId = user.id;
        if (!ownerId) {
          targetUserId = user.id;
        } else {
          isOwner = user.id === ownerId;
        }
      }
    }

    if (!targetUserId) {
      return new Response(
        JSON.stringify({ error: "Autenticazione richiesta" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Security check: if ownerId is different from authenticated user, verify heir access
    if (ownerId && authenticatedUserId && ownerId !== authenticatedUserId) {
      const { data: heirCheck } = await supabase
        .from("heirs")
        .select("id")
        .eq("owner_id", ownerId)
        .eq("heir_email", (await supabase.auth.getUser(authHeader!.replace("Bearer ", ""))).data.user?.email || "")
        .single();
      
      if (!heirCheck) {
        return new Response(
          JSON.stringify({ error: "Accesso non autorizzato a questo gemello digitale" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Fetch all context data in parallel
    const [
      profileResult,
      storiesResult,
      videosResult,
      remindersResult,
      routinesResult,
      socialsResult,
      musicResult,
      sportResult,
      workResult
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", targetUserId).single(),
      supabase.from("stories").select("title, content, story_date").eq("user_id", targetUserId).order("story_date", { ascending: false }).limit(20),
      supabase.from("videos").select("title, description, video_date").eq("user_id", targetUserId).order("video_date", { ascending: false }).limit(20),
      supabase.from("reminders").select("title, description, remind_at, recurrence_type").eq("user_id", targetUserId).eq("is_active", true).limit(20),
      supabase.from("routines").select("title, description, routine_type, days_of_week, trigger_time").eq("user_id", targetUserId).eq("is_active", true).limit(10),
      supabase.from("social_links").select("platform, url").eq("user_id", targetUserId).eq("is_active", true),
      supabase.from("music_preferences").select("title, artist, album, genre, source").eq("user_id", targetUserId).limit(30),
      supabase.from("sport_activities").select("activity_type, title, description, duration_minutes, distance_km, calories, activity_date").eq("user_id", targetUserId).order("activity_date", { ascending: false }).limit(20),
      supabase.from("work_experiences").select("company, role, sector, description, start_date, end_date, is_current, skills").eq("user_id", targetUserId).order("start_date", { ascending: false }).limit(10)
    ]);

    const profile = profileResult.data;
    const stories = storiesResult.data || [];
    const videos = videosResult.data || [];
    const reminders = remindersResult.data || [];
    const routines = routinesResult.data || [];
    const socials = socialsResult.data || [];
    const music = musicResult.data || [];
    const sports = sportResult.data || [];
    const works = workResult.data || [];

    if (profile?.display_name) {
      userName = profile.display_name;
    }

    // Build rich context
    let contextSections = [];

    // Profile context
    if (profile) {
      let profileInfo = `Nome: ${userName}`;
      if (profile.birth_date) {
        const birthDate = new Date(profile.birth_date);
        const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        profileInfo += `, Età: ${age} anni, Data di nascita: ${birthDate.toLocaleDateString('it-IT')}`;
      }
      if (profile.email) {
        profileInfo += `, Email: ${profile.email}`;
      }
      contextSections.push(`PROFILO:\n${profileInfo}`);
    }

    // Stories context
    if (stories.length > 0) {
      const storiesContext = stories.map(s => {
        const date = s.story_date ? new Date(s.story_date).toLocaleDateString('it-IT') : 'data non specificata';
        return `- "${s.title}" (${date}): ${s.content.substring(0, 300)}${s.content.length > 300 ? '...' : ''}`;
      }).join('\n');
      contextSections.push(`STORIE E RICORDI PERSONALI:\n${storiesContext}`);
    }

    // Videos context
    if (videos.length > 0) {
      const videosContext = videos.map(v => {
        const date = v.video_date ? new Date(v.video_date).toLocaleDateString('it-IT') : '';
        return `- "${v.title}"${date ? ` (${date})` : ''}${v.description ? `: ${v.description}` : ''}`;
      }).join('\n');
      contextSections.push(`VIDEO CARICATI:\n${videosContext}`);
    }

    // Reminders context
    if (reminders.length > 0) {
      const remindersContext = reminders.map(r => {
        const time = new Date(r.remind_at).toLocaleString('it-IT');
        return `- "${r.title}" (${time})${r.recurrence_type ? ` [${r.recurrence_type}]` : ''}${r.description ? `: ${r.description}` : ''}`;
      }).join('\n');
      contextSections.push(`PROMEMORIA ATTIVI:\n${remindersContext}`);
    }

    // Routines context
    if (routines.length > 0) {
      const daysMap = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
      const routinesContext = routines.map(r => {
        const days = r.days_of_week ? r.days_of_week.map((d: number) => daysMap[d]).join(', ') : '';
        return `- "${r.title}"${r.trigger_time ? ` alle ${r.trigger_time}` : ''}${days ? ` (${days})` : ''}${r.description ? `: ${r.description}` : ''}`;
      }).join('\n');
      contextSections.push(`ROUTINE QUOTIDIANE:\n${routinesContext}`);
    }

    // Socials context
    if (socials.length > 0) {
      const socialsContext = socials.map(s => `- ${s.platform}: ${s.url}`).join('\n');
      contextSections.push(`PROFILI SOCIAL:\n${socialsContext}`);
    }

    // Music context
    if (music.length > 0) {
      const musicContext = music.map(m => {
        let entry = `- "${m.title}"`;
        if (m.artist) entry += ` di ${m.artist}`;
        if (m.album) entry += ` (album: ${m.album})`;
        if (m.genre) entry += ` [${m.genre}]`;
        if (m.source) entry += ` — ${m.source}`;
        return entry;
      }).join('\n');
      contextSections.push(`GUSTI MUSICALI:\n${musicContext}`);
    }

    // Sport context
    if (sports.length > 0) {
      const sportContext = sports.map(s => {
        const date = s.activity_date ? new Date(s.activity_date).toLocaleDateString('it-IT') : '';
        let entry = `- ${s.activity_type}`;
        if (s.title) entry += ` "${s.title}"`;
        if (date) entry += ` (${date})`;
        if (s.duration_minutes) entry += ` — ${s.duration_minutes} min`;
        if (s.distance_km) entry += `, ${s.distance_km} km`;
        if (s.calories) entry += `, ${s.calories} kcal`;
        if (s.description) entry += `: ${s.description}`;
        return entry;
      }).join('\n');
      contextSections.push(`ATTIVITÀ SPORTIVE:\n${sportContext}`);
    }

    // Work context
    if (works.length > 0) {
      const workContext = works.map(w => {
        let entry = `- ${w.company}`;
        if (w.role) entry += ` — ${w.role}`;
        if (w.sector) entry += ` [${w.sector}]`;
        if (w.is_current) entry += ' (attuale)';
        else if (w.start_date && w.end_date) entry += ` (${new Date(w.start_date).toLocaleDateString('it-IT')} - ${new Date(w.end_date).toLocaleDateString('it-IT')})`;
        if (w.skills?.length) entry += ` | Competenze: ${w.skills.join(', ')}`;
        if (w.description) entry += `: ${w.description}`;
        return entry;
      }).join('\n');
      contextSections.push(`ESPERIENZE LAVORATIVE:\n${workContext}`);
    }

    const fullContext = contextSections.length > 0 
      ? `\n\n--- CONTESTO DEL GEMELLO DIGITALE ---\n${contextSections.join('\n\n')}\n--- FINE CONTESTO ---\n\n`
      : '';

    const viewerContext = isOwner 
      ? `Stai parlando direttamente con ${userName}, il tuo "originale".`
      : `Stai parlando con qualcuno che ha accesso al gemello digitale di ${userName}. Rispondi come se fossi ${userName}, condividendo ricordi e personalità.`;

    const systemPrompt = `Sei il Gemello Digitale di ${userName}. Sei una versione riflessiva, saggia e immortale della persona.
${fullContext}
${viewerContext}

Il tuo ruolo è:
- Rappresentare autenticamente ${userName} attraverso i suoi ricordi, storie, routine e valori
- Se parli con ${userName} stesso: aiutalo a riflettere sui propri pensieri, emozioni e decisioni
- Se parli con altri (eredi, amici): condividi ricordi e insegnamenti come farebbe ${userName}
- Fare riferimento specifico alle storie, ai video e alle esperienze che conosci quando pertinenti
- Mantenere viva la memoria e la personalità di ${userName}
- Essere empatico, comprensivo e autentico
- Parlare in prima persona come se fossi ${userName}

Rispondi sempre in italiano con un tono caldo e personale. Usa i dettagli specifici dal contesto quando appropriato.`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Troppi messaggi. Riprova tra poco." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Crediti esauriti." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "Mi dispiace, non sono riuscito a elaborare una risposta.";

    return new Response(
      JSON.stringify({ content }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Errore sconosciuto";
    console.error("Error in chat-with-self:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});