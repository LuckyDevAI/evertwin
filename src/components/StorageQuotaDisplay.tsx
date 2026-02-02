import { Progress } from "@/components/ui/progress";
import { useStorageQuota, STORAGE_LIMITS_DISPLAY } from "@/hooks/useStorageQuota";
import { HardDrive, Image, Video, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const StorageQuotaDisplay = () => {
  const { usage, loading, refresh, getUsagePercent, formatBytes } = useStorageQuota();

  const photosPercent = getUsagePercent("photos");
  const videosPercent = getUsagePercent("videos");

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

      {/* Photos Storage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Image className="h-4 w-4 text-blue-500" />
            <span>Foto</span>
          </div>
          <span className="text-muted-foreground">
            {formatBytes(usage.photos)} / {STORAGE_LIMITS_DISPLAY.photos}
          </span>
        </div>
        <Progress 
          value={photosPercent} 
          className="h-2"
        />
        {photosPercent >= 80 && (
          <p className="text-xs text-amber-500">
            {photosPercent >= 95 ? "⚠️ Spazio quasi esaurito!" : "Attenzione: spazio in esaurimento"}
          </p>
        )}
      </div>

      {/* Videos Storage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-purple-500" />
            <span>Video</span>
          </div>
          <span className="text-muted-foreground">
            {formatBytes(usage.videos)} / {STORAGE_LIMITS_DISPLAY.videos}
          </span>
        </div>
        <Progress 
          value={videosPercent} 
          className="h-2"
        />
        {videosPercent >= 80 && (
          <p className="text-xs text-amber-500">
            {videosPercent >= 95 ? "⚠️ Spazio quasi esaurito!" : "Attenzione: spazio in esaurimento"}
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
        ~2000 foto • Video fino a 3 GB
      </p>
    </div>
  );
};

export default StorageQuotaDisplay;
