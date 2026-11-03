import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, RotateCcw, Loader2, Inbox } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";

interface TrashItem {
  id: string;
  table: string;
  tableLabel: string;
  title: string;
  deleted_at: string;
  daysLeft: number;
}

const TRASH_TABLES = [
  { name: "memories", label: "Ricordi", titleCol: "title", ownerCol: "user_id" },
  { name: "stories", label: "Storie", titleCol: "title", ownerCol: "user_id" },
  { name: "music_preferences", label: "Musica", titleCol: "title", ownerCol: "user_id" },
  { name: "work_experiences", label: "Lavoro", titleCol: "company", ownerCol: "user_id" },
  { name: "sport_activities", label: "Sport", titleCol: "activity_type", ownerCol: "user_id" },
  { name: "saved_chats", label: "Chat", titleCol: "title", ownerCol: "user_id" },
  { name: "tips", label: "Suggerimenti", titleCol: "title", ownerCol: "user_id" },
  { name: "reminders", label: "Promemoria", titleCol: "title", ownerCol: "user_id" },
  { name: "routines", label: "Routine", titleCol: "title", ownerCol: "user_id" },
  { name: "grocery_items", label: "Spesa", titleCol: "name", ownerCol: "user_id" },
  { name: "videos", label: "Video", titleCol: "title", ownerCol: "user_id" },
  { name: "voice_samples", label: "Campioni vocali", titleCol: "file_name", ownerCol: "user_id" },
  { name: "alarms", label: "Sveglie", titleCol: "title", ownerCol: "user_id" },
  { name: "todos", label: "Attività", titleCol: "title", ownerCol: "user_id" },
  { name: "heirs", label: "Eredi", titleCol: "heir_name", ownerCol: "owner_id" },
  { name: "twin_notes", label: "Pensieri", titleCol: "file_name", ownerCol: "user_id" },
] as const;

const TrashManager = () => {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmPurge, setConfirmPurge] = useState<TrashItem | null>(null);
  const [confirmPurgeAll, setConfirmPurgeAll] = useState(false);

  const loadTrash = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const allItems: TrashItem[] = [];
      const now = Date.now();

      for (const tbl of TRASH_TABLES) {
        const { data, error } = await supabase
          .from(tbl.name as any)
          .select(`id, ${tbl.titleCol}, deleted_at`)
          .eq(tbl.ownerCol, user.id)
          .eq("is_deleted", true)
          .not("deleted_at", "is", null);

        if (error || !data) continue;

        for (const row of data as any[]) {
          const deletedMs = new Date(row.deleted_at).getTime();
          const daysLeft = Math.max(0, 30 - Math.floor((now - deletedMs) / 86400000));
          allItems.push({
            id: row.id,
            table: tbl.name,
            tableLabel: tbl.label,
            title: row[tbl.titleCol] || "(senza titolo)",
            deleted_at: row.deleted_at,
            daysLeft,
          });
        }
      }

      allItems.sort((a, b) => new Date(b.deleted_at).getTime() - new Date(a.deleted_at).getTime());
      setItems(allItems);
    } catch (err) {
      console.error("Trash load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTrash(); }, []);

  const handleRestore = async (item: TrashItem) => {
    setActionLoading(item.id);
    try {
      const { error } = await supabase
        .from(item.table as any)
        .update({ is_deleted: false, deleted_at: null } as any)
        .eq("id", item.id);
      if (error) throw error;
      toast.success(`"${item.title}" ripristinato! ✅`);
      setItems(prev => prev.filter(i => i.id !== item.id));
    } catch (err: any) {
      toast.error("Errore: " + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handlePermanentDelete = async (item: TrashItem) => {
    setConfirmPurge(null);
    setActionLoading(item.id);
    try {
      const { error } = await supabase
        .from(item.table as any)
        .delete()
        .eq("id", item.id);
      if (error) throw error;
      toast.success(`"${item.title}" eliminato definitivamente`);
      setItems(prev => prev.filter(i => i.id !== item.id));
    } catch (err: any) {
      toast.error("Errore: " + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEmptyTrash = async () => {
    setConfirmPurgeAll(false);
    setActionLoading("all");
    try {
      for (const item of items) {
        await supabase.from(item.table as any).delete().eq("id", item.id);
      }
      toast.success("Cestino svuotato 🗑️");
      setItems([]);
    } catch (err: any) {
      toast.error("Errore: " + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-destructive" />
            Cestino
          </h3>
          <p className="text-xs text-muted-foreground">
            {items.length} element{items.length !== 1 ? "i" : "o"} · Eliminazione automatica dopo 30 giorni
          </p>
        </div>
        {items.length > 0 && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmPurgeAll(true)}
            disabled={actionLoading === "all"}
            className="text-xs"
          >
            Svuota tutto
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <Inbox className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">Il Cestino è vuoto</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card key={`${item.table}-${item.id}`} className="border-destructive/20">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">
                      {item.tableLabel}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(item.deleted_at), { addSuffix: true, locale: it })}
                    </span>
                    <span className={`text-[10px] font-medium ${item.daysLeft <= 5 ? "text-destructive" : "text-muted-foreground"}`}>
                      {item.daysLeft}g rimasti
                    </span>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-primary hover:text-primary"
                    onClick={() => handleRestore(item)}
                    disabled={!!actionLoading}
                    title="Ripristina"
                  >
                    {actionLoading === item.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => setConfirmPurge(item)}
                    disabled={!!actionLoading}
                    title="Elimina definitivamente"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm permanent delete single */}
      <AlertDialog open={!!confirmPurge} onOpenChange={() => setConfirmPurge(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminazione definitiva</AlertDialogTitle>
            <AlertDialogDescription>
              "{confirmPurge?.title}" verrà eliminato per sempre. Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmPurge && handlePermanentDelete(confirmPurge)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Elimina per sempre
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm empty all */}
      <AlertDialog open={confirmPurgeAll} onOpenChange={setConfirmPurgeAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Svuotare il Cestino?</AlertDialogTitle>
            <AlertDialogDescription>
              Tutti i {items.length} elementi verranno eliminati definitivamente. Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEmptyTrash}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Svuota tutto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TrashManager;
