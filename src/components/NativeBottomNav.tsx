import { useLocation, useNavigate } from "react-router-dom";
import { Home, MessageCircle, HelpCircle, User, Share2 } from "lucide-react";
import { useIsNativeApp, useIsNativeIOS } from "@/hooks/useIsNativeApp";
import { useIsMobile } from "@/hooks/use-mobile";
import { haptic } from "@/hooks/useHapticFeedback";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import NotificationBadge from '@/components/NotificationBadge';
import { useNotificationBadges } from '@/hooks/useNotificationBadges';

const navItems = [
  { path: "/home", icon: Home, label: "Home" },
  { path: "/home?tab=chat", icon: MessageCircle, label: "Chat" },
  { path: "/faq", icon: HelpCircle, label: "FAQ" },
  { path: "/home?tab=profile", icon: User, label: "Profilo" },
  { path: "share", icon: Share2, label: "Condividi", isShare: true },
];

const shareUrl = typeof window !== "undefined" ? window.location.origin : "https://gemellodigitale.io";
const shareTitle = "Gemello AGI — Il tuo Gemello AGI";

const NativeBottomNav = () => {
  const notificationCounts = useNotificationBadges();
  const totalNotifications = Object.values(notificationCounts).reduce((a, b) => a + b, 0);
  useIsNativeApp();
  const isNativeIOS = useIsNativeIOS();
  useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();


  const currentPath = location.pathname + location.search;

  const isActive = (itemPath: string) => {
    if (itemPath.includes("?tab=")) {
      return currentPath.includes(itemPath.split("?tab=")[1]) && location.pathname === "/home";
    }
    return location.pathname === itemPath && !location.search.includes("tab=");
  };

  const handleShare = async () => {
    haptic("selection");
    if ((navigator as any).share) {
      try {
        await (navigator as any).share({ title: shareTitle, text: shareTitle, url: shareUrl });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copiato!");
    } catch {
      toast.error("Impossibile copiare il link");
    }
  };

  const handleTap = (path: string, isShare?: boolean) => {
    if (isShare) {
      handleShare();
      return;
    }
    haptic("selection");
    if (path === "/home") {
      // Chiude tutte le finestre/funzioni aperte (senza fermare i processi in
      // background come il Cucù) e torna alla dashboard.
      navigate("/home", { replace: true });
      window.dispatchEvent(new Event("gemello:go-home"));
      return;
    }
    navigate(path);
  };

  return (
    <nav
      className={cn("fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 bg-background/95 backdrop-blur-xl", isNativeIOS && "ios-tab-bar")}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
          <button
              key={item.path}
              onClick={() => handleTap(item.path, (item as any).isShare)}
              className={cn(
                 "relative flex flex-col items-center justify-center gap-1 flex-1 h-full min-h-[56px] min-w-[64px] rounded-2xl transition-colors",
                 isNativeIOS && "ios-tab-item",
                active ? "text-primary" : "text-muted-foreground"
              )}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
            >
              {/* Active pill background */}
              {active && (
                <motion.div
                  layoutId="bottomNavPill"
                  className={cn("absolute inset-1 rounded-2xl bg-primary/15", isNativeIOS && "ios-tab-active")}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <motion.div
                whileTap={{ scale: 0.85 }}
                transition={{ duration: 0.1 }}
                className="relative z-10"
              >
                <item.icon className={cn("h-6 w-6", active && "drop-shadow-[0_0_6px_hsl(var(--primary)/0.6)]")} />
                <NotificationBadge
                  count={item.path === '/home' ? totalNotifications : item.path.includes('tab=') ? notificationCounts[item.path.split('tab=')[1]] : 0}
                  className="-right-3 -top-2"
                />
              </motion.div>
              <span className="relative z-10 text-[11px] font-medium leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default NativeBottomNav;
