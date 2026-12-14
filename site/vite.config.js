import { defineConfig } from "vite";

// BASE_PATH is set by the GitHub Pages workflow (for example /repo-name/); local runs use /.
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  build: { outDir: "dist", emptyOutDir: true },
});
