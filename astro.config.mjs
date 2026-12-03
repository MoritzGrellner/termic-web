import { defineConfig } from "astro/config";

// termic.dev landing page, v5.3 brand. Static output, deploys as before (Cloudflare).
export default defineConfig({
  site: "https://termic.dev",
  trailingSlash: "always",
  build: { inlineStylesheets: "auto" },
});
