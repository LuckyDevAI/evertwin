import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface PostprocessRequest {
  text: string;
  language?: string;
  operations?: Array<"punctuation" | "capitalization" | "paragraphs" | "keywords" | "summary" | "sentiment">;
}

interface PostprocessResponse {
  original: string;
  processed: string;
  operations: string[];
  metadata: {
    wordCount: number;
    sentenceCount: number;
    paragraphCount: number;
    keywords?: string[];
    sentiment?: "positive" | "neutral" | "negative";
    sentimentScore?: number;
    summary?: string;
  };
}

function addPunctuation(text: string, lang: string): string {
  let result = text.trim().replace(/\s+/g, " ");
  result = result.charAt(0).toUpperCase() + result.slice(1);

  const chunks = result.split(/\s+/);
  let processed = "";
  let sentenceLen = 0;

  const sentenceEnders = ["però", "quindi", "allora", "poi", "inoltre", "infine", "comunque"];
  const questionWords = ["come", "cosa", "quando", "dove", "perché", "chi", "quale"];

  for (let i = 0; i < chunks.length; i++) {
    const word = chunks[i];
    const lower = word.toLowerCase();
    processed += (i > 0 ? " " : "") + word;
    sentenceLen++;

    const shouldEnd =
      sentenceLen > 15 ||
      sentenceEnders.includes(lower) ||
      (i < chunks.length - 1 && /^[A-Z]/.test(chunks[i + 1]));

    const isQuestion = questionWords.some(q => processed.toLowerCase().includes(q));

    if (shouldEnd && i < chunks.length - 1) {
      processed += isQuestion ? "?" : ".";
      if (i + 1 < chunks.length) {
        chunks[i + 1] = chunks[i + 1].charAt(0).toUpperCase() + chunks[i + 1].slice(1);
      }
      sentenceLen = 0;
    }
  }

  if (!/[.!?]$/.test(processed)) processed += ".";
  return processed;
}

function capitalizeSentences(text: string): string {
  return text.replace(/([.!?]\s+)([a-z])/g, (_, punc, letter) => punc + letter.toUpperCase());
}

function formatParagraphs(text: string): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  const paragraphs: string[] = [];
  let current: string[] = [];
  sentences.forEach((s, i) => {
    current.push(s.trim());
    if (current.length >= 4 || i === sentences.length - 1) {
      paragraphs.push(current.join(" "));
      current = [];
    }
  });
  return paragraphs.join("\n\n");
}

function extractKeywords(text: string, lang: string): string[] {
  const stopWords = lang.startsWith("it")
    ? ["il", "lo", "la", "i", "gli", "le", "un", "uno", "una", "di", "da", "in", "con", "su", "per", "tra", "fra",
       "a", "è", "e", "o", "non", "si", "che", "come", "più", "anche", "ma", "se", "sono", "ho", "hai", "ha", "abbiamo", "hanno"]
    : ["the", "is", "at", "which", "on", "a", "an", "as", "are", "was", "were", "be", "been", "have", "has", "had",
       "do", "does", "did", "will", "would", "should", "could", "can", "may", "might", "of", "in", "to", "for", "with"];

  const words = text.toLowerCase().replace(/[^\w\sàèéìòù]/g, "").split(/\s+/).filter(w => w.length > 3 && !stopWords.includes(w));
  const freq = new Map<string, number>();
  words.forEach(w => freq.set(w, (freq.get(w) ?? 0) + 1));
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word]) => word);
}

function analyzeSentiment(text: string, lang: string): { sentiment: "positive" | "neutral" | "negative"; score: number } {
  const positive = lang.startsWith("it")
    ? ["bene", "ottimo", "buono", "fantastico", "eccellente", "felice", "contento", "meraviglioso", "perfetto", "bellissimo", "straordinario", "amore"]
    : ["good", "great", "excellent", "amazing", "wonderful", "fantastic", "perfect", "beautiful", "awesome", "love", "best", "happy"];
  const negative = lang.startsWith("it")
    ? ["male", "cattivo", "pessimo", "brutto", "terribile", "orribile", "triste", "difficile", "problema", "errore", "sbagliato", "odio"]
    : ["bad", "terrible", "horrible", "awful", "poor", "worst", "hate", "sad", "difficult", "problem", "error", "wrong"];

  const lower = text.toLowerCase();
  let score = 0;
  positive.forEach(w => { score += (lower.match(new RegExp(`\\b${w}\\b`, "g")) ?? []).length; });
  negative.forEach(w => { score -= (lower.match(new RegExp(`\\b${w}\\b`, "g")) ?? []).length; });
  const normalized = Math.max(-1, Math.min(1, score / 10));
  return { sentiment: normalized > 0.2 ? "positive" : normalized < -0.2 ? "negative" : "neutral", score: Math.round(normalized * 100) / 100 };
}

function generateSummary(text: string): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  if (sentences.length <= 3) return text;
  return `${sentences[0].trim()} ${sentences[Math.floor(sentences.length / 2)].trim()} ${sentences[sentences.length - 1].trim()}`;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);

  try {
    const body: PostprocessRequest = await req.json();
    if (!body.text || typeof body.text !== "string") return json({ error: "Campo 'text' obbligatorio" }, 400);

    const lang = body.language ?? "it-IT";
    const ops = body.operations ?? ["punctuation", "capitalization"];
    let processed = body.text;

    if (ops.includes("punctuation")) processed = addPunctuation(processed, lang);
    if (ops.includes("capitalization")) processed = capitalizeSentences(processed);
    if (ops.includes("paragraphs")) processed = formatParagraphs(processed);

    const words = processed.split(/\s+/).filter(Boolean);
    const sentences = processed.match(/[^.!?]+[.!?]+/g) ?? [processed];
    const paragraphs = processed.split(/\n\n+/).filter(Boolean);

    const metadata: PostprocessResponse["metadata"] = {
      wordCount: words.length, sentenceCount: sentences.length, paragraphCount: paragraphs.length,
    };

    if (ops.includes("keywords")) metadata.keywords = extractKeywords(processed, lang);
    if (ops.includes("sentiment")) { const s = analyzeSentiment(processed, lang); metadata.sentiment = s.sentiment; metadata.sentimentScore = s.score; }
    if (ops.includes("summary")) metadata.summary = generateSummary(processed);

    return json({ original: body.text, processed, operations: ops, metadata });
  } catch (err) {
    return json({ error: `Errore: ${(err as Error).message}` }, 500);
  }
});
