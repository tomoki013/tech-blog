import { defineConfig } from "cf/config";

// Assets-only Worker: `pnpm deploy` builds the static Astro site and runs
// `cf deploy ./dist`, which uploads dist/ under this Worker name.
export default defineConfig({
  worker: {
    name: "engineer-blog",
    compatibilityDate: "2026-05-11",
    // Only tomokichi.dev: a second URL would be a copy of the site.
    workersDev: false,
    previewUrls: false,
  },
});
