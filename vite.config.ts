import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const PUBLISHED_BASE = "/personal-finances-app/";

const installableApp = VitePWA({
  registerType: "prompt",
  manifest: {
    name: "Personal Finances",
    short_name: "Finances",
    description: "Net worth tracker",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  },
  workbox: { globPatterns: ["**/*.{js,css,html,png,woff2}"] },
});

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? PUBLISHED_BASE : "/",
  plugins: [react(), installableApp],
  optimizeDeps: { include: ["recharts"] },
  server: { port: 5173, strictPort: true },
}));
