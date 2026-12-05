import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@intertrain-network/wallet-core": here("./vendor/wallet-core/index.js"),
      "@intertrain-network/sdk": here("./vendor/sdk/index.js"),
      "@": here("./"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["{app,components,features,api,hooks,lib,config}/**/*.test.{ts,tsx,js,jsx}"],
    css: false,
  },
});
