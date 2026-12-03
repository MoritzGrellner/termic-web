import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  webServer: { command: "npm run build && npx astro preview --port 4330", url: "http://localhost:4330/", reuseExistingServer: false, timeout: 120_000 },
  use: { baseURL: "http://localhost:4330" },
  projects: [
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
    { name: "tablet-834", use: { viewport: { width: 834, height: 1112 } } },
    { name: "phone-390", use: { ...devices["iPhone 13"], browserName: "chromium" } },
  ],
});
