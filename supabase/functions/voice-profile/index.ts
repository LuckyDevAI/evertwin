// supabase/functions/voice-profile/index.ts
// Deno Edge Function — store/retrieve voice profiles server-side (no external APIs)

import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
};

const profileStore = new Map<string, unknown>();

interface VoiceProfileMeta {
  id:                      string;
  name:                    string;
  createdAt:               number;
  sampleDurationSec:       number;
  pitchMean:               number;
  pitchRange:              number;
  voicedRatio:             number;
  spectralCentroid:        number;
  speakingRateSyllPerSec:  number;
  transform: {
    pitchShiftSemitones: number;
    formantShift:        number;
    bassBoost:           number;
    presenceBoost:       number;
    compressionRatio:    number;
    rate:                number;
  };
}

function validateProfile(data: unknown): { valid: boolean; error?: string } {
  if (!data || typeof data !== "object") return { valid: false, error: "Payload non valido" };
  const d = data as Record<string, unknown>;

  const requiredKeys = ["id", "name", "createdAt", "pitchMean", "transform"];
  for (const key of requiredKeys) {
    if (!(key in d)) return { valid: false, error: `Campo obbligatorio mancante: ${key}` };
  }

  if (typeof d.id !== "string" || !/^vp_\d+_[a-z0-9]+$/.test(d.id)) {
    return { valid: false, error: "ID profilo non valido" };
  }

  if (typeof d.name !== "string" || d.name.length > 100) {
    return { valid: false, error: "Nome non valido (max 100 caratteri)" };
  }

  if (typeof d.pitchMean !== "number" || d.pitchMean < 0 || d.pitchMean > 1000) {
    return { valid: false, error: "pitchMean fuori range" };
  }

  return { valid: true };
}

async function handleSave(req: Request): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); }
  catch { return json({ error: "JSON non valido" }, 400); }

  const { valid, error } = validateProfile(body);
  if (!valid) return json({ error }, 400);

  const profile = body as VoiceProfileMeta;

  const { ...storable } = profile as Record<string, unknown>;
  delete storable.audioBlob;
  delete storable.audioData;

  profileStore.set(profile.id, { ...storable, savedAt: Date.now() });

  return json({ success: true, id: profile.id });
}

function handleList(url: URL): Response {
  const userId = url.searchParams.get("user") ?? "anonymous";
  const all    = [...profileStore.values()] as VoiceProfileMeta[];

  const metas = all
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(({ id, name, createdAt, sampleDurationSec, pitchMean, pitchRange,
            speakingRateSyllPerSec, transform }) => ({
      id, name, createdAt, sampleDurationSec, pitchMean, pitchRange,
      speakingRateSyllPerSec, transform,
    }));

  return json({ profiles: metas, count: metas.length, user: userId });
}

function handleGet(id: string): Response {
  const profile = profileStore.get(id);
  if (!profile) return json({ error: "Profilo non trovato" }, 404);
  return json({ profile });
}

function handleDelete(id: string): Response {
  if (!profileStore.has(id)) return json({ error: "Profilo non trovato" }, 404);
  profileStore.delete(id);
  return json({ success: true, deleted: id });
}

async function handleAnalyzeText(req: Request): Promise<Response> {
  let body: { text?: string; lang?: string } = {};
  try { body = await req.json(); }
  catch { return json({ error: "JSON non valido" }, 400); }

  const text = body.text?.trim() ?? "";
  if (!text) return json({ error: "Campo text obbligatorio" }, 400);

  const words     = text.split(/\s+/).filter(Boolean);
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  const avgWordLen = words.reduce((s, w) => s + w.length, 0) / (words.length || 1);

  const hasNumbers    = /\d/.test(text);
  const hasAbbrev     = /\b(dr|dott|sig|prof|ing|avv|ecc|art|tel)\./i.test(text);
  const hasCapsWords  = /\b[A-Z]{2,}\b/.test(text);
  const longSentences = sentences.filter(s => s.split(/\s+/).length > 20).length;

  const prosodyHints: string[] = [];
  if (avgWordLen > 7)   prosodyHints.push("Testo tecnico: considera rate ridotto (0.85)");
  if (hasNumbers)       prosodyHints.push("Numeri presenti: verifica la lettura cifra per cifra");
  if (hasAbbrev)        prosodyHints.push("Abbreviazioni: potrebbero essere lette in modo inatteso");
  if (hasCapsWords)     prosodyHints.push("Acronimi presenti: potrebbero essere letti lettera per lettera");
  if (longSentences > 0) prosodyHints.push("Frasi lunghe: considera di spezzarle per migliore prosodia");

  return json({
    wordCount:     words.length,
    sentenceCount: sentences.length,
    avgWordLength: Math.round(avgWordLen * 10) / 10,
    estimatedSec:  Math.ceil((words.length / 150) * 60),
    prosodyHints,
    complexity:    avgWordLen > 8 ? "high" : avgWordLen > 5 ? "medium" : "low",
  });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  const url      = new URL(req.url);
  const segments = url.pathname.replace(/^\/functions\/v1\/voice-profile\/?/, "").split("/").filter(Boolean);
  const [resource, id] = segments;

  try {
    if (req.method === "POST" && resource === "save") return handleSave(req);
    if (req.method === "POST" && resource === "analyze-text") return handleAnalyzeText(req);
    if (req.method === "GET" && resource === "list") return handleList(url);
    if (req.method === "GET" && resource === "get" && id) return handleGet(id);
    if (req.method === "DELETE" && resource === "delete" && id) return handleDelete(id);

    return json({ error: "Rotta non trovata" }, 404);
  } catch (err) {
    return json({ error: `Errore interno: ${(err as Error).message}` }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}
