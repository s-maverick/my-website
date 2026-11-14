import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Netlify sets COMMIT_REF and URL during a deploy; locally we ask git and leave the URL empty.
function commitSha() {
  if (process.env.COMMIT_REF) return process.env.COMMIT_REF;
  try {
    return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}
// read by index.html (%VITE_SITE_URL%) so share-preview images get an absolute URL
process.env.VITE_SITE_URL = process.env.URL ?? "";

export default defineConfig({
  define: {
    __BUILD_SHA__: JSON.stringify(commitSha().slice(0, 7)),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    target: "es2022",
    // three.js lives in its own lazy chunk (see src/components/StageCanvas.tsx)
    chunkSizeWarningLimit: 800,
  },
});
