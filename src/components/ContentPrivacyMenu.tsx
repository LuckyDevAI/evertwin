import { useState } from "react";
import { MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface ContentPrivacyState {
  isOnline: boolean;
  isPublic: boolean;
  isBackup: boolean;
}

interface ContentPrivacyMenuProps {
  contentId: string;
  initialState?: Partial<ContentPrivacyState>;
  onStateChange?: (contentId: string, state: ContentPrivacyState) => void;
  onEdit?: () => void;
  onAdd?: () => void;
  onDelete?: () => void;
}

const ContentPrivacyMenu = ({
  contentId,
  initialState,
  onStateChange,
  onEdit,
  onAdd,
  onDelete,
}: ContentPrivacyMenuProps) => {
  const [state, setState] = useState<ContentPrivacyState>({
    isOnline: initialState?.isOnline ?? false,
    isPublic: initialState?.isPublic ?? false,
    isBackup: initialState?.isBackup ?? false,
  });

  const handleChange = (key: keyof ContentPrivacyState, value: boolean) => {
    const newState = { ...state, [key]: value };
    setState(newState);
    onStateChange?.(contentId, newState);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="p-1.5 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-colors shadow-md"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreVertical className="h-4 w-4 text-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-72 p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Switch I: Solo Locale / Anche Online */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: state.isOnline ? "rgb(3,5,255)" : "rgb(255,5,3)" }}
          >
            {state.isOnline ? "Anche Online" : "Solo Locale"}
          </span>
          <Switch
            checked={state.isOnline}
            onCheckedChange={(val) => handleChange("isOnline", val)}
            className="data-[state=checked]:bg-[rgb(3,5,255)] data-[state=unchecked]:bg-[rgb(255,5,3)]"
          />
        </div>

        {/* Switch II: Pubblico / Privato */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: "rgb(5,255,3)" }}
          >
            {state.isPublic ? "Contenuto Pubblico" : "Contenuto Privato"}
          </span>
          <Switch
            checked={state.isPublic}
            onCheckedChange={(val) => handleChange("isPublic", val)}
            className="data-[state=checked]:bg-[rgb(5,255,3)] data-[state=unchecked]:bg-[rgb(5,255,3)]"
          />
        </div>

        {/* Switch III: Backup */}
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-xs font-medium"
            style={{ color: state.isBackup ? "rgb(5,255,3)" : "rgb(255,5,3)" }}
          >
            {state.isBackup
              ? "Aggiungi al Backup Online"
              : "Non aggiungere ai Backup"}
          </span>
          <Switch
            checked={state.isBackup}
            onCheckedChange={(val) => handleChange("isBackup", val)}
            className="data-[state=checked]:bg-[rgb(5,255,3)] data-[state=unchecked]:bg-[rgb(255,5,3)]"
          />
        </div>

        {/* Edit Actions */}
        <DropdownMenuSeparator />
        <div className="flex items-center justify-center gap-2 py-1">
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit} className="text-xs gap-1">
              <Pencil className="h-3 w-3" />
              Modifica
            </Button>
          )}
          {onAdd && (
            <Button variant="ghost" size="sm" onClick={onAdd} className="text-xs gap-1">
              <Plus className="h-3 w-3" />
              Aggiungi
            </Button>
          )}
          {onDelete && (
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-xs gap-1 text-destructive hover:text-destructive">
              <Trash2 className="h-3 w-3" />
              Cancella
            </Button>
          )}
        </div>

        {/* GDPR Notice */}
        <DropdownMenuSeparator />
        <div className="pt-1">
          <p className="text-[10px] text-muted-foreground text-center leading-tight">
            HAI IL TOTALE CONTROLLO DEI TUOI DATI.
            <br />
            <span className="opacity-70">
              (GDPR Ue 2016/679, General Data Protection Regulation)
            </span>
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ContentPrivacyMenu;
