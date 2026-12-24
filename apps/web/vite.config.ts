import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        {
          src: "node_modules/cm-chessboard/assets/**/*.svg",
          dest: "cm-chessboard",
          rename: { stripBase: 3 },
        },
      ],
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // C5/R-003: webContentLoader lazy-imports every data/content/level-*/**
        // file individually; group them back by level so each level-N still
        // costs one network fetch no matter how many of its files get touched.
        manualChunks(id) {
          const match = /\/data\/content\/(level-\d+)\//.exec(id);
          if (match) return `content-${match[1]}`;
        },
      },
    },
  },
});
