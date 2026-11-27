// Riconosce il nome di una funzione pronunciato a voce ("Apri Cruciverba").
const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const COMMAND_PREFIX = /^(?:per favore |ehi gemello |gemello )?(?:apri(?:mi)?|avvia|mostra(?:mi)?|vai (?:a|su|in|alla|al)|fammi vedere|lancia)\s+(?:la |il |lo |le |i |gli |l )?/;

export function stripVoiceCommand(spoken: string): string {
  return norm(spoken).replace(COMMAND_PREFIX, "").trim();
}

function distance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Restituisce l'etichetta della funzione corrispondente, oppure null. */
export function matchVoiceFunction(spoken: string, labels: string[]): string | null {
  const q = stripVoiceCommand(spoken);
  if (!q) return null;
  const items = labels.map(label => ({ label, n: norm(label) })).filter(i => i.n);
  const exact = items.find(i => i.n === q);
  if (exact) return exact.label;
  const contained = items.filter(i => i.n.length >= 3 && (` ${q} `.includes(` ${i.n} `) || i.n.startsWith(q + " ")))
    .sort((a, b) => b.n.length - a.n.length);
  if (contained.length) return contained[0].label;
  let best: { label: string; d: number } | null = null;
  for (const i of items) {
    if (i.n.length < 5) continue;
    const d = distance(q, i.n);
    const max = i.n.length >= 8 ? 2 : 1;
    if (d <= max && (!best || d < best.d)) best = { label: i.label, d };
  }
  return best?.label ?? null;
}
