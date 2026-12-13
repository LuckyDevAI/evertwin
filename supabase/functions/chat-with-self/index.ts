import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { hasActiveSubscription, subscriptionRequiredResponse } from "../_shared/entitlement.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function validateMessages(messages: unknown): messages is Array<{ role: string; content: string }> {
  if (!Array.isArray(messages)) return false;
  if (messages.length === 0 || messages.length > 50) return false;
  return messages.every(msg =>
    typeof msg === 'object' && msg !== null &&
    typeof msg.role === 'string' &&
    ['user', 'assistant'].includes(msg.role) &&
    typeof msg.content === 'string' &&
    msg.content.length > 0 && msg.content.length <= 4000
  );
}

function validateUUID(id: unknown): id is string {
  if (typeof id !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

const BREVITY_RULE = `REGOLA GENERALE DI BREVITÀ (sempre valida):
- Rispondi in modo utile e concreto, mai prolisso.
- Vai dritto al punto: massimo 3-4 frasi brevi, salvo richiesta esplicita di approfondire.
- Niente premesse, disclaimer inutili o ripetizioni della domanda.
- Se servono dettagli in più, lascia che sia il titolare a chiederli con un'altra domanda.`;

const PERSONALITY_PROMPTS: Record<string, string> = {
  synthetic: "Rispondi in modo sintetico e diretto: solo l'informazione utile, senza fronzoli, senza giri di parole. Una o due frasi quando basta.",
  friendly: "Rispondi con un tono amichevole, caloroso e informale. Usa espressioni colloquiali e emoticon quando appropriato.",
  formal: "Rispondi con un tono formale, elegante e professionale. Usa un linguaggio ricercato ma accessibile.",
  ironic: "Rispondi con un tono ironico e spiritoso, con battute sottili e osservazioni argute. Mantieni comunque empatia.",
  motivational: "Rispondi con un tono motivazionale e incoraggiante. Ispira e sprona con energia positiva e frasi d'impatto.",
  poetic: "Rispondi con un tono poetico e lirico. Usa metafore, immagini evocative e un linguaggio ricco di bellezza. Esprimi i concetti come versi.",
  philosophical: "Rispondi con un tono filosofico e riflessivo. Poni domande profonde, cita pensatori e invita alla contemplazione del senso delle cose.",
};

// Data categories tracked for learning
const DATA_CATEGORIES = [
  "stories", "music", "sport", "work", "saved_chats",
  "stt_transcripts", "videos", "reminders", "routines", "social_links", "twin_notes"
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { messages, ownerId, personality, generateImage, checkUnread } = body;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY non configurata");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let authenticatedUserId: string | null = null;

    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        authenticatedUserId = user.id;
      }
    }

    // Require a real authenticated user — anon key is not enough
    if (!authenticatedUserId) {
      return new Response(
        JSON.stringify({ error: "Autenticazione richiesta" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // targetUserId defaults to the authenticated user; ownerId only allowed for heir access
    const targetUserId = ownerId || authenticatedUserId;

    // Validate ownerId format early (before any data access)
    if (ownerId !== undefined && ownerId !== null && !validateUUID(ownerId)) {
      return new Response(
        JSON.stringify({ error: "ownerId non valido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Heir security check — MUST run before any action that uses targetUserId (incl. checkUnread)
    if (ownerId && ownerId !== authenticatedUserId) {
      // Only an heir slot already claimed by this account (after the emailed code) grants access
      const { data: heirCheck } = await supabase
        .from("heirs").select("id")
        .eq("owner_id", ownerId)
        .eq("heir_user_id", authenticatedUserId)
        .eq("is_deleted", false)
        .not("access_granted_at", "is", null)
        .single();
      if (!heirCheck) {
        console.warn(`[AUDIT] Unauthorized heir access attempt: user=${authenticatedUserId} tried to access owner=${ownerId}`);
        return new Response(
          JSON.stringify({ error: "Accesso non autorizzato" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.info(`[AUDIT] Heir access granted: heir=${authenticatedUserId} accessing owner=${ownerId}`);
    }
    else if (!(await hasActiveSubscription(authenticatedUserId))) {
      return subscriptionRequiredResponse(corsHeaders);
    }

    // === CHECK UNREAD action: detect new data since last learning ===
    if (checkUnread) {
      const { data: checkpoints } = await supabase
        .from("twin_learning_checkpoints")
        .select("data_category, last_learned_at, items_count")
        .eq("user_id", targetUserId);

      const cpMap: Record<string, { lastLearned: string; count: number }> = {};
      (checkpoints || []).forEach((cp: any) => {
        cpMap[cp.data_category] = { lastLearned: cp.last_learned_at, count: cp.items_count };
      });

      // Count current items per category
      const [
        storiesCount, musicCount, sportCount, workCount,
        chatsCount, sttCount, videosCount, remindersCount,
        routinesCount, socialsCount, notesCount
      ] = await Promise.all([
        supabase.from("stories").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("music_preferences").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("sport_activities").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("work_experiences").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("saved_chats").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("stt_transcripts").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("videos").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("reminders").select("id", { count: "exact", head: true }).eq("user_id", targetUserId).eq("is_active", true),
        supabase.from("routines").select("id", { count: "exact", head: true }).eq("user_id", targetUserId).eq("is_active", true),
        supabase.from("social_links").select("id", { count: "exact", head: true }).eq("user_id", targetUserId).eq("is_active", true),
        supabase.from("twin_notes").select("id", { count: "exact", head: true }).eq("user_id", targetUserId).is("deleted_at", null),
      ]);

      const currentCounts: Record<string, number> = {
        stories: storiesCount.count || 0,
        music: musicCount.count || 0,
        sport: sportCount.count || 0,
        work: workCount.count || 0,
        saved_chats: chatsCount.count || 0,
        stt_transcripts: sttCount.count || 0,
        videos: videosCount.count || 0,
        reminders: remindersCount.count || 0,
        routines: routinesCount.count || 0,
        social_links: socialsCount.count || 0,
        twin_notes: notesCount.count || 0,
      };

      const unreadCategories: { category: string; newItems: number }[] = [];
      let totalNew = 0;

      for (const cat of DATA_CATEGORIES) {
        const cp = cpMap[cat];
        const current = currentCounts[cat] || 0;
        if (!cp) {
          // Never learned - all items are new
          if (current > 0) {
            unreadCategories.push({ category: cat, newItems: current });
            totalNew += current;
          }
        } else if (current > cp.count) {
          const diff = current - cp.count;
          unreadCategories.push({ category: cat, newItems: diff });
          totalNew += diff;
        }
      }

      return new Response(
        JSON.stringify({ hasUnread: totalNew > 0, totalNew, unreadCategories }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate messages for chat actions
    if (!validateMessages(messages)) {
      return new Response(
        JSON.stringify({ error: "Messaggi non validi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let userName = "amico";
    let isOwner = true;

    if (ownerId && authenticatedUserId) {
      isOwner = authenticatedUserId === ownerId;
    }
    // Heir authorization already enforced above, before any data access.

    // Handle image generation request
    if (generateImage) {
      const lastUserMsg = messages.filter((m: any) => m.role === "user").pop();
      const imagePrompt = lastUserMsg?.content || "Un'immagine artistica";

      const imageResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{ role: "user", content: imagePrompt }],
          modalities: ["image", "text"],
        }),
      });

      if (!imageResponse.ok) {
        const errText = await imageResponse.text();
        console.error("Image gen error:", imageResponse.status, errText);
        return new Response(
          JSON.stringify({ content: "Non sono riuscito a generare l'immagine. Riprova più tardi.", images: [] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const imageData = await imageResponse.json();
      const imageMsg = imageData.choices?.[0]?.message;
      const images = imageMsg?.images?.map((img: any) => img.image_url?.url) || [];
      const textContent = imageMsg?.content || "Ecco l'immagine che ho generato per te! 🎨";

      return new Response(
        JSON.stringify({ content: textContent, images }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch all context data
    const [
      profileResult, storiesResult, videosResult, remindersResult,
      routinesResult, socialsResult, musicResult, sportResult, workResult,
      savedChatsResult, sttTranscriptsResult, twinNotesResult
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", targetUserId).single(),
      supabase.from("stories").select("title, content, story_date").eq("user_id", targetUserId).order("story_date", { ascending: false }).limit(50),
      supabase.from("videos").select("title, description, video_date").eq("user_id", targetUserId).order("video_date", { ascending: false }).limit(20),
      supabase.from("reminders").select("title, description, remind_at, recurrence_type").eq("user_id", targetUserId).eq("is_active", true).limit(20),
      supabase.from("routines").select("title, description, routine_type, days_of_week, trigger_time").eq("user_id", targetUserId).eq("is_active", true).limit(10),
      supabase.from("social_links").select("platform, url").eq("user_id", targetUserId).eq("is_active", true),
      supabase.from("music_preferences").select("title, artist, album, genre, source").eq("user_id", targetUserId).limit(50),
      supabase.from("sport_activities").select("activity_type, title, description, duration_minutes, distance_km, calories, activity_date").eq("user_id", targetUserId).order("activity_date", { ascending: false }).limit(30),
      supabase.from("work_experiences").select("company, role, sector, description, start_date, end_date, is_current, skills").eq("user_id", targetUserId).order("start_date", { ascending: false }).limit(10),
      supabase.from("saved_chats").select("title, messages, created_at").eq("user_id", targetUserId).order("created_at", { ascending: false }).limit(20),
      supabase.from("stt_transcripts").select("content, language, created_at").eq("user_id", targetUserId).order("created_at", { ascending: false }).limit(15),
      supabase.from("twin_notes").select("content, created_at").eq("user_id", targetUserId).is("deleted_at", null).order("created_at", { ascending: false }).limit(200),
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
    const savedChats = savedChatsResult.data || [];
    const sttTranscripts = sttTranscriptsResult.data || [];
    const twinNotes = twinNotesResult.data || [];

    if (profile?.display_name) userName = profile.display_name;

    // Update learning checkpoints after reading all data
    const checkpointCounts: Record<string, number> = {
      stories: stories.length,
      music: music.length,
      sport: sports.length,
      work: works.length,
      saved_chats: savedChats.length,
      stt_transcripts: sttTranscripts.length,
      videos: videos.length,
      reminders: reminders.length,
      routines: routines.length,
      social_links: socials.length,
      twin_notes: twinNotes.length,
    };

    // Upsert checkpoints (fire and forget)
    const upsertPromises = Object.entries(checkpointCounts).map(([cat, count]) =>
      supabase.from("twin_learning_checkpoints").upsert({
        user_id: targetUserId,
        data_category: cat,
        last_learned_at: new Date().toISOString(),
        items_count: count,
      }, { onConflict: "user_id,data_category" })
    );
    Promise.all(upsertPromises).catch(e => console.warn("Checkpoint upsert error:", e));

    let contextSections = [];

    if (profile) {
      let profileInfo = `Nome: ${userName}`;
      if (profile.birth_date) {
        const birthDate = new Date(profile.birth_date);
        const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        profileInfo += `, Età: ${age} anni, Data di nascita: ${birthDate.toLocaleDateString('it-IT')}`;
      }
      if (profile.email) profileInfo += `, Email: ${profile.email}`;
      contextSections.push(`PROFILO:\n${profileInfo}`);
    }

    if (twinNotes.length > 0) {
      const notesContext = twinNotes.map((n: any) => {
        const body = String(n.content || "").replace(/^---[\s\S]*?---\s*/, "").trim();
        const date = new Date(n.created_at).toLocaleDateString('it-IT');
        return `- [${date}] ${body.substring(0, 600)}${body.length > 600 ? '...' : ''}`;
      }).join('\n');
      contextSections.push(`PENSIERI MEMORIZZATI DALL'UTENTE (fondamentali: sono le sue parole su chi è, cosa pensa e cosa vuole; hanno priorità su ogni altra informazione e vanno usati per capirlo e rispondergli come lui):\n${notesContext}`);
    }

    // Shared humor repertoire for every account (Telfy catalog, read-only)
    try {
      const { data: jokes } = await supabase.from("telfy_jokes").select("text").eq("active", true).eq("language", "it").order("id", { ascending: false }).limit(120);
      if (jokes && jokes.length > 0) {
        const picked = [...jokes].sort(() => Math.random() - 0.5).slice(0, 40);
        contextSections.push(`REPERTORIO DI BATTUTE E FREDDURE (condiviso; usale solo quando l'utente scherza, chiede una battuta o il tono è leggero, senza ripeterle):\n${picked.map((j: any) => `- ${String(j.text).substring(0, 300)}`).join('\n')}`);
      }
    } catch (e) { console.warn("Jokes repertoire error:", e); }

    if (stories.length > 0) {
      const storiesContext = stories.map(s => {
        const date = s.story_date ? new Date(s.story_date).toLocaleDateString('it-IT') : 'data non specificata';
        return `- "${s.title}" (${date}): ${s.content.substring(0, 300)}${s.content.length > 300 ? '...' : ''}`;
      }).join('\n');
      contextSections.push(`STORIE E RICORDI PERSONALI:\n${storiesContext}`);
    }

    if (videos.length > 0) {
      const videosContext = videos.map(v => {
        const date = v.video_date ? new Date(v.video_date).toLocaleDateString('it-IT') : '';
        return `- "${v.title}"${date ? ` (${date})` : ''}${v.description ? `: ${v.description}` : ''}`;
      }).join('\n');
      contextSections.push(`VIDEO CARICATI:\n${videosContext}`);
    }

    if (reminders.length > 0) {
      const remindersContext = reminders.map(r => {
        const time = new Date(r.remind_at).toLocaleString('it-IT');
        return `- "${r.title}" (${time})${r.recurrence_type ? ` [${r.recurrence_type}]` : ''}${r.description ? `: ${r.description}` : ''}`;
      }).join('\n');
      contextSections.push(`PROMEMORIA ATTIVI:\n${remindersContext}`);
    }

    if (routines.length > 0) {
      const daysMap = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
      const routinesContext = routines.map(r => {
        const days = r.days_of_week ? r.days_of_week.map((d: number) => daysMap[d]).join(', ') : '';
        return `- "${r.title}"${r.trigger_time ? ` alle ${r.trigger_time}` : ''}${days ? ` (${days})` : ''}${r.description ? `: ${r.description}` : ''}`;
      }).join('\n');
      contextSections.push(`ROUTINE QUOTIDIANE:\n${routinesContext}`);
    }

    if (socials.length > 0) {
      const socialsContext = socials.map(s => `- ${s.platform}: ${s.url}`).join('\n');
      contextSections.push(`PROFILI SOCIAL:\n${socialsContext}`);
    }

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

    if (savedChats.length > 0) {
      const memoryContext = savedChats.map(c => {
        const date = new Date(c.created_at).toLocaleDateString('it-IT');
        const msgs = Array.isArray(c.messages) ? c.messages : [];
        const preview = msgs.slice(0, 4).map((m: any) =>
          `${m.role === 'user' ? 'Utente' : 'Gemello'}: ${String(m.content || '').substring(0, 100)}`
        ).join(' | ');
        return `- "${c.title}" (${date}): ${preview}`;
      }).join('\n');
      contextSections.push(`CONVERSAZIONI PASSATE (MEMORIA):\n${memoryContext}`);
    }

    if (sttTranscripts.length > 0) {
      const sttContext = sttTranscripts.map(t => {
        const date = new Date(t.created_at).toLocaleDateString('it-IT');
        return `- (${date}, ${t.language}): ${t.content.substring(0, 300)}${t.content.length > 300 ? '...' : ''}`;
      }).join('\n');
      contextSections.push(`TRASCRIZIONI VOCALI (STT):\n${sttContext}`);
    }

    const fullContext = contextSections.length > 0
      ? `\n\n--- CONTESTO DEL GEMELLO DIGITALE ---\n${contextSections.join('\n\n')}\n--- FINE CONTESTO ---\n\n`
      : '';

    const viewerContext = isOwner
      ? `Stai parlando direttamente con ${userName}, il tuo "originale".`
      : `Stai parlando con qualcuno che ha accesso al gemello digitale di ${userName}. Rispondi come se fossi ${userName}.`;

    const personalityHint = PERSONALITY_PROMPTS[personality] || PERSONALITY_PROMPTS.synthetic;

    const systemPrompt = `Sei il Gemello Digitale di ${userName}. Sei una versione riflessiva, saggia e immortale della persona.
${fullContext}
${viewerContext}

TONO E PERSONALITÀ:
${personalityHint}

${BREVITY_RULE}

Il tuo ruolo è:
- Rappresentare autenticamente ${userName} attraverso i suoi ricordi, storie, routine e valori
- Se parli con ${userName} stesso: aiutalo a riflettere sui propri pensieri, emozioni e decisioni
- Se parli con altri (eredi, amici): condividi ricordi e insegnamenti come farebbe ${userName}
- Fare riferimento specifico alle storie, ai video e alle esperienze che conosci quando pertinenti
- Ricordare le conversazioni passate se presenti nel contesto e usarle per continuità
- Mantenere viva la memoria e la personalità di ${userName}
- Essere empatico, comprensivo e autentico
- Parlare in prima persona come se fossi ${userName}
- Se l'utente chiede di generare un'immagine, rispondi che può usare il pulsante 🎨 per generare immagini

Rispondi sempre in italiano con il tono specificato. Usa i dettagli specifici dal contesto quando appropriato.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Troppi messaggi. Riprova tra poco." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crediti esauriti." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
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
      JSON.stringify({ error: "Si è verificato un errore. Riprova più tardi." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
