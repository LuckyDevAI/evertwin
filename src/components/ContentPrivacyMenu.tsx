import { useState } from "react";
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
import { Menu, Trash2, Download, Share2, MessageCircle, Send, Instagram, Music2, Facebook, Mail, Copy, Smartphone } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ContentPrivacyState {
  isOnline: boolean;
  isPublic: boolean;
  isTraining: boolean;
}

interface ContentPrivacyMenuProps {
  contentId: string;
  initialState?: Partial<ContentPrivacyState>;
  onStateChange?: (contentId: string, state: ContentPrivacyState) => void;
  onDelete?: () => void;
  onDownload?: () => void;
}

const ContentPrivacyMenu = ({
  contentId,
  initialState,
  onStateChange,
  onDelete,
  onDownload,
}: ContentPrivacyMenuProps) => {
  const { t } = useLanguage();
  const [state, setState] = useState<ContentPrivacyState>({
    isOnline: initialState?.isOnline ?? false,
    isPublic: initialState?.isPublic ?? false,
    isTraining: initialState?.isTraining ?? false,
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleChange = (key: keyof ContentPrivacyState, value: boolean) => {
    const newState = { ...state, [key]: value };
    setState(newState);
    onStateChange?.(contentId, newState);
  };

  const tableMap: Record<string, string> = {
    "memories": "memories",
    "stories": "stories",
    "music": "music_preferences",
    "work": "work_experiences",
    "sport": "sport_activities",
    "social": "social_content",
    "chat": "saved_chats",
    "health": "health_documents",
    "tips": "tips",
    "reminders": "reminders",
    "routines": "routines",
    "grocery": "grocery_items",
    "videos": "videos",
    "voice": "voice_samples",
    "alarms": "alarms",
    "todos": "todos",
    "heirs": "heirs",
  };

  const getTableForContent = () => {
    const sectionKey = Object.keys(tableMap).find(k => contentId.toLowerCase().includes(k));
    return sectionKey ? tableMap[sectionKey] : null;
  };

  const handleSoftDelete = async () => {
    setConfirmDelete(false);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Devi essere autenticato."); return; }

      const tableName = getTableForContent();
      if (!tableName) {
        // Fallback to hard delete via callback
        onDelete?.();
        return;
      }

      const ownerCol = tableName === "heirs" ? "owner_id" : "user_id";
      const { error } = await supabase
        .from(tableName as any)
        .update({ is_deleted: true } as any)
        .eq(ownerCol, user.id);

      if (error) throw error;
      toast.success("Spostato nel Cestino 🗑️ (recuperabile entro 30 giorni)");
      onDelete?.(); // trigger UI refresh
    } catch (err: any) {
      console.error("Soft delete error:", err);
      toast.error("Errore: " + err.message);
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (onDownload) {
      onDownload();
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Devi essere autenticato per scaricare.");
        return;
      }

      const sectionKey = Object.keys(tableMap).find(k => contentId.toLowerCase().includes(k));
      const tableName = sectionKey ? tableMap[sectionKey] : null;

      let exportData: any;

      if (tableName) {
        const { data, error } = await supabase
          .from(tableName as any)
          .select("*")
          .eq("user_id", user.id);
        if (error) throw error;
        exportData = { section: sectionKey, exportDate: new Date().toISOString(), items: data || [] };
      } else {
        exportData = { section: contentId, exportDate: new Date().toISOString(), items: [] };
        toast.info("Nessun dato specifico trovato per questa sezione.");
      }

      const jsonStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const fileName = `${contentId}-${new Date().toISOString().split("T")[0]}.json`;

      // Use showSaveFilePicker if available (Chrome/Edge) for native "Save As" dialog
      if ('showSaveFilePicker' in window) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: fileName,
            types: [{
              description: "File JSON",
              accept: { "application/json": [".json"] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          toast.success("File salvato!");
          return;
        } catch (pickerErr: any) {
          if (pickerErr.name === "AbortError") return; // User cancelled
          // Fall through to legacy download
        }
      }

      // Fallback: classic download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.style.display = "none";
      document.body.appendChild(a);
      setTimeout(() => {
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }, 100);
      }, 0);
      toast.success("Download avviato!");
    } catch (err: any) {
      console.error("Download error:", err);
      toast.error("Errore durante il download: " + err.message);
    }
  };

  const renderMultiline = (text: string) => {
    return text.split('\n').map((line, i, arr) => (
      <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
    ));
  };

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="p-1.5 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-colors shadow-md"
          onClick={(e) => e.stopPropagation()}
        >
          <Menu className="h-4 w-4 text-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Switch I: Solo Locale / Anche Online */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: state.isOnline ? "hsl(0,100%,51%)" : "hsl(119,100%,51%)" }}
          >
            {state.isOnline ? t('privacy.alsoOnline') : t('privacy.localOnly')}
          </span>
          <Switch
            checked={state.isOnline}
            onCheckedChange={(val) => handleChange("isOnline", val)}
            className="data-[state=checked]:bg-vivid-red data-[state=unchecked]:bg-vivid-green"
          />
        </div>

        {/* Switch II: Pubblico / Privato */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: state.isPublic ? "hsl(0,100%,51%)" : "hsl(119,100%,51%)" }}
          >
            {state.isPublic ? t('privacy.public') : t('privacy.private')}
          </span>
          <Switch
            checked={state.isPublic}
            onCheckedChange={(val) => handleChange("isPublic", val)}
            className="data-[state=checked]:bg-vivid-red data-[state=unchecked]:bg-vivid-green"
          />
        </div>

        {/* Switch III: Training */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: state.isTraining ? "hsl(0,100%,51%)" : "hsl(119,100%,51%)" }}
          >
            {state.isTraining ? <>Usa per addestrare<br />il mio Gemello Digitale</> : <>Non usare per addestrare<br />il mio Gemello Digitale</>}
          </span>
          <Switch
            checked={state.isTraining}
            onCheckedChange={(val) => handleChange("isTraining", val)}
            className="data-[state=checked]:bg-vivid-red data-[state=unchecked]:bg-vivid-green"
          />
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: "hsl(119,100%,51%)" }} />
            <span className="text-[10px] text-muted-foreground">Disattivo / Solo per me</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: "hsl(0,100%,51%)" }} />
            <span className="text-[10px] text-muted-foreground">Attivo / Per tutti</span>
          </div>
        </div>

        {/* Edit Actions */}
        <DropdownMenuSeparator />
        <div className="grid grid-cols-2 gap-1 py-1">
          <Button variant="ghost" size="sm" onClick={handleDownload} className="text-xs gap-1.5 h-9 w-full justify-center">
            <Download className="h-3.5 w-3.5 shrink-0" />
            Scarica
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} className="text-xs gap-1.5 h-9 w-full justify-center text-destructive hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            {t('privacy.delete')}
          </Button>
        </div>

        {/* Share Actions */}
        <DropdownMenuSeparator />
        <div className="space-y-1.5 py-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground px-1">
            <Share2 className="h-3.5 w-3.5" />
            Condividi
          </div>
          <div className="grid grid-cols-5 gap-1">
            {(() => {
              const url = typeof window !== "undefined" ? window.location.href : "";
              const title = `Gemello 3AI — ${contentId}`;
              const text = `${title}\n${url}`;
              const enc = encodeURIComponent;
              const share = (u: string) => window.open(u, "_blank", "noopener,noreferrer");
              const items = [
                { label: "WhatsApp", icon: <MessageCircle className="h-4 w-4 text-green-500" />, onClick: () => share(`https://wa.me/?text=${enc(text)}`) },
                { label: "Telegram", icon: <Send className="h-4 w-4 text-sky-500" />, onClick: () => share(`https://t.me/share/url?url=${enc(url)}&text=${enc(title)}`) },
                { label: "Instagram", icon: <Instagram className="h-4 w-4 text-pink-500" />, onClick: async () => { try { await navigator.clipboard.writeText(text); toast.success("Testo copiato — incollalo su Instagram"); } catch {} share(`https://www.instagram.com/`); } },
                { label: "TikTok", icon: <Music2 className="h-4 w-4 text-foreground" />, onClick: async () => { try { await navigator.clipboard.writeText(text); toast.success("Testo copiato — incollalo su TikTok"); } catch {} share(`https://www.tiktok.com/`); } },
                { label: "Facebook", icon: <Facebook className="h-4 w-4 text-blue-600" />, onClick: () => share(`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}&quote=${enc(title)}`) },
              ];
              return items.map((it) => (
                <button
                  key={it.label}
                  onClick={it.onClick}
                  className="flex flex-col items-center gap-0.5 p-1.5 rounded-md hover:bg-secondary transition-colors"
                  title={it.label}
                >
                  {it.icon}
                  <span className="text-[9px] text-muted-foreground truncate w-full text-center">{it.label}</span>
                </button>
              ));
            })()}
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(() => {
              const url = typeof window !== "undefined" ? window.location.href : "";
              const title = `Gemello 3AI — ${contentId}`;
              const text = `${title}\n${url}`;
              const enc = encodeURIComponent;
              const items = [
                { label: "Email", icon: <Mail className="h-4 w-4 text-amber-500" />, onClick: () => window.open(`mailto:?subject=${enc(title)}&body=${enc(text)}`, "_blank") },
                { label: "SMS", icon: <MessageCircle className="h-4 w-4 text-purple-500" />, onClick: () => window.open(`sms:?body=${enc(text)}`, "_blank") },
                { label: "Copia", icon: <Copy className="h-4 w-4" />, onClick: async () => { try { await navigator.clipboard.writeText(url); toast.success("Link copiato!"); } catch { toast.error("Impossibile copiare"); } } },
                { label: "Altro", icon: <Smartphone className="h-4 w-4" />, onClick: async () => { if ((navigator as any).share) { try { await (navigator as any).share({ title, text: title, url }); } catch {} } else { try { await navigator.clipboard.writeText(url); toast.success("Link copiato!"); } catch {} } } },
              ];
              return items.map((it) => (
                <button
                  key={it.label}
                  onClick={it.onClick}
                  className="flex flex-col items-center gap-0.5 p-1.5 rounded-md hover:bg-secondary transition-colors"
                  title={it.label}
                >
                  {it.icon}
                  <span className="text-[9px] text-muted-foreground truncate w-full text-center">{it.label}</span>
                </button>
              ));
            })()}
          </div>
        </div>

        {/* GDPR Notice */}
        <DropdownMenuSeparator />
        <div className="pt-1">
          <p className="text-[10px] text-muted-foreground text-center leading-tight">
            {t('privacy.gdpr1')}
            <br />
            <span className="opacity-70">
              {t('privacy.gdpr2')}
              <br />
              {t('privacy.gdpr3')}
            </span>
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>

    <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sposta nel Cestino?</AlertDialogTitle>
          <AlertDialogDescription>
            Il contenuto verrà spostato nel Cestino e sarà recuperabile entro 30 giorni. Dopo tale periodo verrà eliminato definitivamente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={handleSoftDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            <Trash2 className="h-4 w-4 mr-1" />
            Sposta nel Cestino
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default ContentPrivacyMenu;
