import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve, dirname } from "path";
import { copyFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  plugins: [
    react(),
    {
      name: "copy-content-css",
      writeBundle() {
        try {
          mkdirSync(resolve(__dirname, "dist"), { recursive: true });
          copyFileSync(
            resolve(__dirname, "src/content.css"),
            resolve(__dirname, "dist/content.css")
          );
        } catch (error) {
          console.error("Failed to copy content.css:", error);
        }
      },
    },
  ],
  build: {
    outDir: "dist",
    minify: false, // Disable minification for better Chrome compatibility
    rollupOptions: {
      input: {
        popup: resolve(__dirname, "popup.html"),
        background: resolve(__dirname, "src/background.ts"),
        content: resolve(__dirname, "src/content.ts"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
        format: "es",
        inlineDynamicImports: false,
      },
    },
  },
  base: "./", // Use relative paths for Chrome extension
});
