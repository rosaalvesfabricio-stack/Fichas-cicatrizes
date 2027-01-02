import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: "index.html",
        background: "background.html",
        travel: "travel.html",
        chest: "chest.html",
        merchant: "merchant.html",
        ruler: "ruler.html",
        caravan: "caravan.html",
        area: "area-tool.html"
      }
    }
  }
});
