import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: "index.html",
        travel: "travel.html",
        chest: "chest.html",
        merchant: "merchant.html",
        audio: "audio.html",
        audioRuntime: "audio-runtime.html"
      }
    }
  }
});
