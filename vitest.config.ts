import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // PGlite e le prove jsdom sotto carico parallelo superano i timeout predefiniti.
    hookTimeout: 30000,
    testTimeout: 30000,
    // Troppi database PGlite WASM simultanei si rallentano a vicenda: pochi fork alla volta.
    pool: "forks",
    poolOptions: { forks: { maxForks: 4, minForks: 1 } },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
