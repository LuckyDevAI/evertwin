import { Progress } from "@/components/ui/progress";
import { useStorageQuota, STORAGE_LIMITS_DISPLAY, StorageType } from "@/hooks/useStorageQuota";
import { HardDrive, Image, Video, RefreshCw, Mic, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const ITEMS: { type: StorageType; label: string; icon: typeof Image; colorClass: string }[] = [
  { type: "photos", label: "Foto", icon: Image, colorClass: "text-blue-500" },
  { type: "videos", label: "Video", icon: Video, colorClass: "text-purple-500" },
  { type: "audio", label: "Audio", icon: Mic, colorClass: "text-emerald-500" },
  { type: "chats", label: "Chiaccherate", icon: MessageCircle, colorClass: "text-amber-500" },
];

const StorageQuotaDisplay = () => {
  const { usage, loading, refresh, getUsagePercent, formatBytes } = useStorageQuota();

  return (
    <div className="p-4 border border-border rounded-xl bg-secondary/20 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HardDrive className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Spazio di Archiviazione</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refresh}
          disabled={loading}
          className="h-8 w-8 p-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {ITEMS.map(({ type, label, icon: Icon, colorClass }) => {
          const percent = getUsagePercent(type);
          return (
            <div key={type} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${colorClass}`} />
                  <span>{label}</span>
                </div>
                <span className="text-muted-foreground text-xs">
                  {formatBytes(usage[type])} / {STORAGE_LIMITS_DISPLAY[type]}
                </span>
              </div>
              <Progress value={percent} className="h-2" />
              {percent >= 80 && (
                <p className="text-xs text-amber-500">
                  {percent >= 95 ? "⚠️ Quasi esaurito!" : "In esaurimento"}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
        ~2000 foto • Video fino a 3 GB • Audio fino a 500 MB
      </p>
    </div>
  );
};

export default StorageQuotaDisplay;
