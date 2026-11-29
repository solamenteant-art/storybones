import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base: the app deploys under a subpath on GitHub Pages and must
// work from any of them without a rebuild.
export default defineConfig({
  plugins: [react()],
  base: "./",
});
