import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const SPLASH_KEY = "gemello_splash_shown";
const SPLASH_DURATION = 1800; // ms

interface NativeSplashScreenProps {
  onComplete: () => void;
}

const NativeSplashScreen = ({ onComplete }: NativeSplashScreenProps) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem(SPLASH_KEY, "1");
      setTimeout(onComplete, 400); // wait for exit animation
    }, SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] bg-background flex flex-col items-center justify-center"
        >
          {/* App Icon */}
          <motion.img
            src="/pwa-icon-512.png"
            alt="Gemello 3AI"
            className="w-28 h-28 rounded-3xl shadow-2xl"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* App Name */}
          <motion.h1
            className="mt-6 text-2xl font-bold text-foreground font-display tracking-tight"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
          >
            Gemello 3AI
          </motion.h1>

          {/* Tagline */}
          <motion.p
            className="mt-2 text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.4 }}
          >
            Il tuo gemello digitale
          </motion.p>

          {/* Loading indicator */}
          <motion.div
            className="mt-10 w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            transition={{ delay: 0.7, duration: 0.3 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export { SPLASH_KEY };
export default NativeSplashScreen;
