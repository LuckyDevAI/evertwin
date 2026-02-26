import { useEffect, useRef, useState, useCallback } from "react";

interface PullToRefreshOptions {
  threshold?: number; // px to trigger refresh (default 80)
  onRefresh?: () => void;
}

export function usePullToRefresh({ threshold = 80, onRefresh }: PullToRefreshOptions = {}) {
  const [pulling, setPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const isDragging = useRef(false);

  const doRefresh = useCallback(() => {
    setRefreshing(true);
    setPullDistance(0);
    setPulling(false);
    if (onRefresh) {
      onRefresh();
    } else {
      // Default: check SW update then reload
      if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.getRegistration().then((reg) => {
          reg?.update().then(() => window.location.reload());
        });
      } else {
        window.location.reload();
      }
    }
  }, [onRefresh]);

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      // Only activate when scrolled to top
      if (window.scrollY <= 0) {
        startY.current = e.touches[0].clientY;
        isDragging.current = true;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging.current || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0 && window.scrollY <= 0) {
        const dist = Math.min(dy * 0.5, threshold * 1.8);
        setPullDistance(dist);
        setPulling(true);
      } else {
        setPullDistance(0);
        setPulling(false);
      }
    };

    const onTouchEnd = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      if (pullDistance >= threshold && !refreshing) {
        doRefresh();
      } else {
        setPullDistance(0);
        setPulling(false);
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [pullDistance, threshold, refreshing, doRefresh]);

  return { pulling, pullDistance, refreshing, threshold };
}
