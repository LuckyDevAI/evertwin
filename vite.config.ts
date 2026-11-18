import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";
import fs from "fs";
import { PRERENDER_ROUTES, PRIVATE_PATHS, SITE_URL } from "./prerender.config";

// robots.txt generato dalla stessa configurazione del prerender, così crawler,
// sitemap e pagine pubbliche restano sempre coerenti.
const buildRobotsTxt = () =>
  [
    "User-agent: *",
    "Allow: /",
    "",
    "# Pagine pubbliche prerenderizzate (HTML statico indicizzabile):",
    ...PRERENDER_ROUTES.map((route) => `# ${route.path}`),
    "",
    "# Pagine private: restano scansionabili perché usano",
    '# <meta name="robots" content="noindex, nofollow"> nell\'HTML,',
    "# così Google può leggerle e rimuoverle dall'indice.",
    ...PRIVATE_PATHS.map((path) => `# ${path}`),
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");

// Emits a real static HTML file per public route so crawlers get title,
// description, canonical and readable content without executing JS.
const prerenderPlugin = () => ({
  name: "seo-prerender",
  apply: "build" as const,
  closeBundle() {
    const outDir = path.resolve(__dirname, "dist");
    const shellPath = path.join(outDir, "index.html");
    if (!fs.existsSync(shellPath)) return;
    const shell = fs.readFileSync(shellPath, "utf-8");
    const escapeHtml = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");

    for (const route of PRERENDER_ROUTES) {
      const canonical = `${SITE_URL}${route.path}`;
      let html = shell
        .replace(/<title[^>]*>[\s\S]*?<\/title>/, `<title data-rh="true">${route.title}</title>`)
        .replace(
          /<meta data-rh="true" name="description"[^>]*>/,
          `<meta data-rh="true" name="description" content="${route.description}" />`,
        )
        .replace(
          /<link data-rh="true" rel="canonical"[^>]*>/,
          `<link data-rh="true" rel="canonical" href="${canonical}" />`,
        )
        .replace(
          /<meta data-rh="true" property="og:title"[^>]*>/,
          `<meta data-rh="true" property="og:title" content="${route.title}" />`,
        )
        .replace(
          /<meta data-rh="true" property="og:description"[^>]*>/,
          `<meta data-rh="true" property="og:description" content="${route.description}" />`,
        )
        .replace(
          /<meta data-rh="true" property="og:url"[^>]*>/,
          `<meta data-rh="true" property="og:url" content="${canonical}" />`,
        );

      const staticBlock = `<main id="seo-prerender" aria-label="Contenuto statico della pagina"><h1>${escapeHtml(route.h1)}</h1>${route.body
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join("")}</main>`;
      html = html.replace("</body>", `${staticBlock}</body>`);

      const dir = path.join(outDir, route.path.replace(/^\//, ""));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "index.html"), html);
    }

    // robots.txt allineato alle rotte prerenderizzate (sovrascrive la copia di public/)
    fs.writeFileSync(path.join(outDir, "robots.txt"), buildRobotsTxt());
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mcpPlugin(),
    mode === "development" && componentTagger(),
    prerenderPlugin(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "apple-touch-icon.png", "pwa-icon-192.png", "pwa-icon-512.png", "pwa-icon-maskable-512.png"],
      selfDestroying: false,
      manifest: {
        name: "Gemello AGI – Preserva la Tua Identità per Sempre",
        lang: "it",
        dir: "ltr",
        short_name: "Gemello AGI",
        description: "Il tuo gemello AGI personale. Archivia memorie, clona la tua voce e gestisci la tua eredità digitale.",
        theme_color: "#0f172a",
        background_color: "#0f172a",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/home",
        shortcuts: [
          {
            name: "Nuova Chat",
            short_name: "Chat",
            url: "/home?tab=chat",
            icons: [{ src: "/pwa-icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Dashboard",
            short_name: "Home",
            url: "/home",
            icons: [{ src: "/pwa-icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Aggiungi Ricordo",
            short_name: "Ricordo",
            url: "/home?tab=memories",
            icons: [{ src: "/pwa-icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Lista Spesa",
            short_name: "Spesa",
            url: "/home?tab=grocery",
            icons: [{ src: "/pwa-icon-192.png", sizes: "192x192" }],
          },
        ],
        icons: [
          {
            src: "/pwa-icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Modelli AI locali (WebLLM/onnx): caricati on-demand, mai precacheati
        globIgnores: ["**/index--*.js", "**/italian-words-*.js", "**/*.wasm", "**/transformers.web-*.js"],
        // 4 MB in produzione (build minificata). In dev il bundle non è minificato
        // e supererebbe il limite facendo fallire la build.
        maximumFileSizeToCacheInBytes: mode === "production" ? 4 * 1024 * 1024 : 12 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/msvftyilkmzpkkmkkses\.supabase\.co\/storage\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage-cache",
              expiration: {
                // Requisiti qualità Google Play: meno bitmap in memoria/cache
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 3, // 3 days
                purgeOnQuotaError: true,
              },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Chunk splitting: riduce il picco di memoria di parsing su Android
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router)/.test(id)) return "vendor-react";
          if (id.includes("@supabase")) return "vendor-supabase";
          if (id.includes("framer-motion")) return "vendor-motion";
          if (id.includes("three") || id.includes("@react-three")) return "vendor-three";
          if (id.includes("recharts") || id.includes("d3-")) return "vendor-charts";
          if (id.includes("@radix-ui")) return "vendor-ui";
          // il resto resta nei chunk dinamici: caricato solo quando serve
        },
      },
    },
  },
  esbuild: {
    // Rimuove log e debugger dalla build di produzione (ottimizzazione codice)
    drop: mode === "production" ? ["console", "debugger"] : [],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "framer-motion"],
  },
}));

