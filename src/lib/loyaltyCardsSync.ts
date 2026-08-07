// Cloud sync for Loyalty Cards ("Carte Fedeltà").
// Cards are stored per-user in the `loyalty_cards` table so they follow the
// account across every device (iPhone, Android, web).
import { supabase } from "@/integrations/supabase/client";
import type { LoyaltyCard, BarcodeFormat, CardCategory } from "@/components/LoyaltyCards";

type Row = {
  id: string;
  name: string;
  card_number: string;
  format: string;
  category: string;
  gradient: string;
  text_color: string;
  points: number | null;
  expiry: string | null;
  notes: string | null;
  last_used_at: string | null;
  created_at: string;
  updated_at: string;
};

const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export const newCardId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`.padEnd(36, "0");

const rowToCard = (r: Row): LoyaltyCard => ({
  id: r.id,
  name: r.name,
  cardNumber: r.card_number,
  format: r.format as BarcodeFormat,
  category: r.category as CardCategory,
  gradient: r.gradient,
  textColor: r.text_color,
  points: r.points,
  expiry: r.expiry,
  notes: r.notes ?? "",
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  lastUsedAt: r.last_used_at ?? undefined,
});

const cardToRow = (c: LoyaltyCard, userId: string) => ({
  id: isUuid(c.id) ? c.id : newCardId(),
  user_id: userId,
  name: c.name,
  card_number: c.cardNumber,
  format: c.format,
  category: c.category,
  gradient: c.gradient,
  text_color: c.textColor,
  points: c.points,
  expiry: c.expiry || null,
  notes: c.notes ?? "",
  last_used_at: c.lastUsedAt ?? null,
  is_deleted: false,
});

export async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export async function fetchCloudCards(): Promise<LoyaltyCard[]> {
  const { data, error } = await supabase
    .from("loyalty_cards")
    .select("*")
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Row[]).map(rowToCard);
}

/** Insert or update a card in the cloud. Returns the (possibly new) card id. */
export async function upsertCloudCard(card: LoyaltyCard, userId: string): Promise<string> {
  const row = cardToRow(card, userId);
  const { error } = await supabase.from("loyalty_cards").upsert(row, { onConflict: "id" });
  if (error) throw error;
  return row.id;
}

export async function deleteCloudCard(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const { error } = await supabase
    .from("loyalty_cards")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) throw error;
}

/** Push local-only cards to the cloud (first sign-in migration). */
export async function pushLocalCards(
  cards: LoyaltyCard[],
  userId: string,
): Promise<LoyaltyCard[]> {
  if (cards.length === 0) return [];
  const rows = cards.map(c => cardToRow(c, userId));
  const { error } = await supabase.from("loyalty_cards").upsert(rows, { onConflict: "id" });
  if (error) throw error;
  return cards.map((c, i) => ({ ...c, id: rows[i].id }));
}
