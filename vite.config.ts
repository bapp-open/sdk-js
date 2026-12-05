import path from "path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

import { peerDependencies } from "./package.json";

export default defineConfig({
  plugins: [dts()],
  build: {
    copyPublicDir: false,
    lib: {
      // An array, not an object: with preserveModules every entry keeps its
      // path (dist/lib/index.js, dist/lib/server.js, dist/lib/browser.js).
      entry: [
        path.resolve(__dirname, "lib/index.ts"),
        path.resolve(__dirname, "lib/server.ts"),
        path.resolve(__dirname, "lib/browser.ts"),
      ],
      formats: ["es"],
    },
    rollupOptions: {
      external: Object.keys(peerDependencies),
      output: {
        preserveModules: true,
        entryFileNames: "[name].js",
      },
    },
  },
});
