import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  root: ".",
  base: "./",
  build: {
    outDir: "dist",
    assetsDir: "assets",
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // themes.test.ts reads tokens.css?raw; Vitest stubs CSS out unless told otherwise.
    css: { include: [/tokens\.css/] },
  },
});
