import { defineConfig } from "vite";

// BASE_PATH is set by the GitHub Pages workflow (for example /repo-name/); local runs use /.
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // licenses.txt lists every bundled dependency's license, written from node_modules at build
    // time so it never goes stale; legal comments keep each library's own notice, such as
    // GSAP's banner, in the shipped code (T040).
    license: { fileName: "licenses.txt" },
    rolldownOptions: { output: { comments: { legal: true } } },
  },
});
