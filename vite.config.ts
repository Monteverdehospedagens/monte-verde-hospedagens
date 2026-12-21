import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Configuração do Vite (a ferramenta que "monta" o site a partir do nosso código)
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["marca/icone_dourado_transparente.png"],
      manifest: {
        name: "Monte Verde Hospedagens",
        short_name: "Monte Verde",
        description: "Sistema de gestão da Monte Verde Hospedagens",
        theme_color: "#41452F",
        background_color: "#F2EDE1",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/marca/icone_dourado_transparente.png",
            sizes: "117x171",
            type: "image/png",
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});
