import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        travel: resolve(__dirname, "travel.html"),
        chest: resolve(__dirname, "chest.html")
      }
    }
  }
});
