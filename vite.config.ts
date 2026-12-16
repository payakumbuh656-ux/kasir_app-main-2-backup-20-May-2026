import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const BUILD_ID = String(Date.now());

export default defineConfig({
  base: "./",

  define: {
    __APP_BUILD__: JSON.stringify(process.env.NODE_ENV === "production" || process.argv.includes("build") ? BUILD_ID : "dev"),
  },

  plugins: [
    {
      // version.json lets open tabs notice a new deploy (see UpdateBanner).
      name: "indotech-version-file",
      apply: "build",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ build: BUILD_ID }) });
      },
    },
    react(),
    tailwindcss(),

    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        navigateFallbackDenylist: [/version\.json$/],
        globIgnores: ["**/version.json"],
      },

      manifest: {
        name: "IndoTech POS",
        short_name: "IndoTech",
        description: "Sistem Kasir IndoTech POS",
        theme_color: "#4f46e5",
        background_color: "#ffffff",
        display: "standalone",

        icons: [
          {
            src: "/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],

  build: {
    outDir: "dist-react",
    emptyOutDir: true,
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
