import { defineConfig } from "vite";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
export default defineConfig({
  base: "./", publicDir: false,
  plugins: [{ name: "copy-classic-runtime-files", closeBundle() {
    const from = resolve("src/js"), to = resolve("dist/src/js");
    if (existsSync(from)) { mkdirSync(to, { recursive: true }); cpSync(from, to, { recursive: true }); }
    for (const file of ["manifest.json", "sw.js", "icon-192.png", "icon-512.png"]) {
      cpSync(resolve(file), resolve("dist", file));
    }
  }}],
  build: { outDir: "dist", emptyOutDir: true }
});
