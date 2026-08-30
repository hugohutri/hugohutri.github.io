import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const sha = (() => {
  try {
    return execSync("git rev-parse --short HEAD").toString().trim();
  } catch {
    return "local";
  }
})();

export default defineConfig({
  base: "/",
  plugins: [react()],
  define: {
    __COMMIT__: JSON.stringify(sha),
    __BUILT__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  build: {
    target: "es2022",
    cssTarget: "chrome110",
    assetsInlineLimit: 2048,
  },
});
