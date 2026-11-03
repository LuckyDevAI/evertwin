// "Memorizza" command: turns a spoken/typed thought into an atomic Obsidian-style Markdown note.

const TRIGGER_RE = /^\s*(memorizza|memorizzare|memoria|ricorda|ricordati|ricordatelo|annota|salva\s+(?:questo\s+)?pensiero)\b[\s,:;.\-–—!]*/i;

const STOPWORDS = new Set(
  "il lo la i gli le un uno una di a da in con su per tra fra e o ma che chi non mi ti si ci vi ne del dello della dei degli delle al allo alla ai agli alle dal dalla dai nel nello nella nei nelle sul sulla sui sulle col questo questa quello quella sono sei è era ero ho hai ha abbiamo hanno avere essere mio mia miei mie tuo tua suo sua nostro molto poco più meno sempre mai quando come dove perché perche oggi ieri domani anche ancora già gia solo tutto tutti cosa fatto fare faccio piace piacciono voglio devo posso".split(" "),
);

/** Returns the thought text when the message is a memorize command, otherwise null. */
export function extractMemorizeCommand(text: string): string | null {
  const m = text.match(TRIGGER_RE);
  if (!m) return null;
  const rest = text.slice(m[0].length).trim();
  return rest.length > 0 ? rest : null;
}

function normalizeWord(w: string): string {
  return w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

/** Picks keywords (most meaningful words) from the thought. */
export function extractKeywords(thought: string, max = 3): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const raw of thought.split(/\s+/)) {
    const w = normalizeWord(raw);
    if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w) || seen.has(w)) continue;
    seen.add(w);
    words.push(w);
  }
  // Prefer longer words while keeping original order for ties
  return [...words].sort((a, b) => b.length - a.length).slice(0, max);
}

function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function buildNoteFileName(thought: string, date: Date): string {
  const kw = extractKeywords(thought, 1)[0] || "pensiero";
  return `${localDate(date)}_${kw}.md`;
}

export interface TwinNoteDraft {
  file_name: string;
  title: string;
  tags: string[];
  content: string;
}

export function buildTwinNote(thought: string, date: Date = new Date()): TwinNoteDraft {
  const tags = extractKeywords(thought, 3);
  const title = tags[0] || "pensiero";
  const content = [
    "---",
    `data: ${date.toISOString()}`,
    `titolo: ${title}`,
    `tags: [${tags.join(", ")}]`,
    "fonte: memorizza",
    "---",
    "",
    thought.trim(),
    "",
  ].join("\n");
  return { file_name: buildNoteFileName(thought, date), title, tags, content };
}
