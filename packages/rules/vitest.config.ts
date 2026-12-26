import { defineConfig } from "vitest/config";
import path from "node:path";

/** Separate from the app's tests because it installs from npm, so it needs the internet. */
export default defineConfig({
  root: import.meta.dirname,
  test: { environment: "node", include: ["test/**/*.test.ts"], testTimeout: 60_000 },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "../..") } },
});
