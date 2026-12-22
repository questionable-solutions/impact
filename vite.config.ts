import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { logisticsModelPlugin } from "./build/logistics-model-plugin.ts";

export default defineConfig({
  base: "./",
  plugins: [react(), logisticsModelPlugin()],
});
