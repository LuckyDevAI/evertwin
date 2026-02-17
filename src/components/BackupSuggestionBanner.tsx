import { useState, useEffect } from "react";
import { useStorageQuota } from "@/hooks/useStorageQuota";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const BACKUP_THRESHOLD = 250 * 1024 * 1024; // 250 MB
const LS_KEY = "last_backup_total_bytes";
const LS_DISMISSED_KEY = "backup_banner_dismissed_at";

interface BackupSuggestionBannerProps {
  onNavigateToBackup: () => void;
}

const BackupSuggestionBanner = ({ onNavigateToBackup }: BackupSuggestionBannerProps) => {
  const { usage, loading, formatBytes } = useStorageQuota();
  const [visible, setVisible] = useState(false);
  const [newDataSize, setNewDataSize] = useState(0);

  useEffect(() => {
    if (loading) return;

    const totalBytes = usage.photos + usage.videos + usage.audio + usage.chats;
    const lastBackupTotal = parseInt(localStorage.getItem(LS_KEY) || "0", 10);
    const diff = totalBytes - lastBackupTotal;

    // Check if dismissed in the last 24h
    const dismissedAt = localStorage.getItem(LS_DISMISSED_KEY);
    if (dismissedAt && Date.now() - parseInt(dismissedAt, 10) < 24 * 60 * 60 * 1000) {
      return;
    }

    if (diff >= BACKUP_THRESHOLD) {
      setNewDataSize(diff);
      setVisible(true);
    }
  }, [usage, loading]);

  const handleDismiss = () => {
    localStorage.setItem(LS_DISMISSED_KEY, Date.now().toString());
    setVisible(false);
  };

  const handleBackup = () => {
    onNavigateToBackup();
  };

  /** Called externally after a successful backup to reset the counter */
  if (!visible) return null;

  return (
    <div className="relative p-4 rounded-xl border border-primary/30 bg-primary/5 flex items-center gap-3">
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
        <Download className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">Consigliato: esegui un backup</p>
        <p className="text-xs text-muted-foreground">
          Hai accumulato <span className="font-semibold text-primary">{formatBytes(newDataSize)}</span> di nuovi dati dall'ultimo backup.
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Button size="sm" variant="default" onClick={handleBackup}>
          Backup
        </Button>
        <button onClick={handleDismiss} className="p-1 rounded hover:bg-muted transition-colors">
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};

/** Call this after a successful backup export to mark current usage as "backed up" */
export const markBackupDone = (totalBytes: number) => {
  localStorage.setItem(LS_KEY, totalBytes.toString());
  localStorage.removeItem(LS_DISMISSED_KEY);
};

export default BackupSuggestionBanner;
