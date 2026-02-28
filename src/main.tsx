import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@fontsource/roboto-condensed/600.css";
import "@fontsource/roboto-condensed/700.css";
import App from "./App.tsx";
import "./index.css";

// Register service worker only in production to avoid preview/dev cache issues
if (import.meta.env.PROD) {
  registerSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        // Check for updates immediately on every app open
        registration.update();
        // Then check every 50 minutes
        setInterval(() => registration.update(), 50 * 60 * 1000);
      }
    },
    onNeedRefresh() {
      // Auto-reload when new version available
      window.location.reload();
    },
  });
}

createRoot(document.getElementById("root")!).render(<App />);
