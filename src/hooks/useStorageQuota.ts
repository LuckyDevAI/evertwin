import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

// Storage limits in bytes
export const STORAGE_LIMITS = {
  photos: 1 * 1024 * 1024 * 1024, // 1 GB
  videos: 3 * 1024 * 1024 * 1024, // 3 GB
};

export const STORAGE_LIMITS_DISPLAY = {
  photos: "1 GB",
  videos: "3 GB",
};

interface StorageUsage {
  photos: number;
  videos: number;
}

interface UseStorageQuotaReturn {
  usage: StorageUsage;
  loading: boolean;
  refresh: () => Promise<void>;
  checkQuota: (type: "photos" | "videos", fileSize: number) => { allowed: boolean; message?: string };
  getUsagePercent: (type: "photos" | "videos") => number;
  formatBytes: (bytes: number) => string;
}

export const useStorageQuota = (): UseStorageQuotaReturn => {
  const [usage, setUsage] = useState<StorageUsage>({ photos: 0, videos: 0 });
  const [loading, setLoading] = useState(true);

  const formatBytes = useCallback((bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }, []);

  const calculateStorageUsage = useCallback(async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setLoading(false);
        return;
      }

      const userId = userData.user.id;

      // Calculate photos storage from life-memories bucket
      let photosSize = 0;
      const { data: memoriesFiles } = await supabase.storage
        .from("life-memories")
        .list("memories", { limit: 1000 });
      
      if (memoriesFiles) {
        for (const file of memoriesFiles) {
          if (file.metadata?.size) {
            // Check if it's an image
            const mimeType = file.metadata?.mimetype || "";
            if (mimeType.startsWith("image/")) {
              photosSize += file.metadata.size;
            }
          }
        }
      }

      // Also check profile avatars
      const { data: avatarFiles } = await supabase.storage
        .from("profile-avatars")
        .list(userId, { limit: 100 });
      
      if (avatarFiles) {
        for (const file of avatarFiles) {
          if (file.metadata?.size) {
            photosSize += file.metadata.size;
          }
        }
      }

      // Calculate videos storage
      let videosSize = 0;
      const { data: videoFiles } = await supabase.storage
        .from("videos")
        .list(userId, { limit: 1000 });
      
      if (videoFiles) {
        for (const file of videoFiles) {
          if (file.metadata?.size) {
            videosSize += file.metadata.size;
          }
        }
      }

      // Also check video memories
      if (memoriesFiles) {
        for (const file of memoriesFiles) {
          if (file.metadata?.size) {
            const mimeType = file.metadata?.mimetype || "";
            if (mimeType.startsWith("video/")) {
              videosSize += file.metadata.size;
            }
          }
        }
      }

      setUsage({ photos: photosSize, videos: videosSize });
    } catch (error) {
      console.error("Error calculating storage usage:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await calculateStorageUsage();
  }, [calculateStorageUsage]);

  const checkQuota = useCallback(
    (type: "photos" | "videos", fileSize: number): { allowed: boolean; message?: string } => {
      const limit = STORAGE_LIMITS[type];
      const currentUsage = usage[type];
      const newTotal = currentUsage + fileSize;

      if (newTotal > limit) {
        const remaining = limit - currentUsage;
        return {
          allowed: false,
          message: `Spazio insufficiente. Hai ${formatBytes(remaining)} disponibili per ${type === "photos" ? "le foto" : "i video"}. Il file è ${formatBytes(fileSize)}.`,
        };
      }

      return { allowed: true };
    },
    [usage, formatBytes]
  );

  const getUsagePercent = useCallback(
    (type: "photos" | "videos"): number => {
      const limit = STORAGE_LIMITS[type];
      const currentUsage = usage[type];
      return Math.min((currentUsage / limit) * 100, 100);
    },
    [usage]
  );

  useEffect(() => {
    calculateStorageUsage();
  }, [calculateStorageUsage]);

  return {
    usage,
    loading,
    refresh,
    checkQuota,
    getUsagePercent,
    formatBytes,
  };
};
