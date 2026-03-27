import { useLocation, useNavigate } from "react-router-dom";
import { Home, MessageCircle, HelpCircle, Settings } from "lucide-react";
import { useIsNativeApp } from "@/hooks/useIsNativeApp";
import { haptic } from "@/hooks/useHapticFeedback";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/home", icon: Home, label: "Home" },
  { path: "/home?tab=chat", icon: MessageCircle, label: "Chat" },
  { path: "/faq", icon: HelpCircle, label: "FAQ" },
  { path: "/home?tab=settings", icon: Settings, label: "Impostazioni" },
];

const NativeBottomNav = () => {
  const isNative = useIsNativeApp();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isNative) return null;

  const currentPath = location.pathname + location.search;

  const isActive = (itemPath: string) => {
    if (itemPath.includes("?tab=")) {
      return currentPath.includes(itemPath.split("?tab=")[1]) && location.pathname === "/home";
    }
    return location.pathname === itemPath && !location.search.includes("tab=");
  };

  const handleTap = (path: string) => {
    haptic("selection");
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 bg-background/95 backdrop-blur-xl safe-area-bottom">
      <div className="flex items-center justify-around h-14">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => handleTap(item.path)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              {/* Active indicator dot */}
              {active && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute -top-px left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <motion.div
                whileTap={{ scale: 0.85 }}
                transition={{ duration: 0.1 }}
              >
                <item.icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_6px_hsl(var(--primary)/0.6)]")} />
              </motion.div>
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default NativeBottomNav;
