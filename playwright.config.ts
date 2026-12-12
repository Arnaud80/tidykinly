import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  // CI runners (ubuntu-latest, private repo) have 2 vCPUs; the Playwright
  // default would be a single worker and more oversubscribes the stack.
  // Local runs keep the default derived from the machine.
  workers: process.env.CI ? 2 : undefined,
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  webServer: {
    // Dev server: the OAuth e2e specs instrument /src/api.ts, which only
    // exists under Vite dev. Vite transforms are cached, so this stays cheap.
    command: "npm run dev -- --port 4173 --strictPort --bypass-lock",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
});
