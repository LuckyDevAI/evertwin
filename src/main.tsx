import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource/cascadia-code/400.css";
import "@fontsource/cascadia-code/500.css";
import "@fontsource/cascadia-code/600.css";
import "@fontsource/cascadia-code/700.css";
import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import App from "./App.tsx";
import "./index.css";

// Force update service worker on every page load
registerSW({
  onRegisteredSW(swUrl, registration) {
    if (registration) {
      // Check for updates immediately
      registration.update();
      // Then check every 60 seconds
      setInterval(() => registration.update(), 60 * 1000);
    }
  },
  onNeedRefresh() {
    // Auto-reload when new version available
    window.location.reload();
  },
});

createRoot(document.getElementById("root")!).render(<App />);
