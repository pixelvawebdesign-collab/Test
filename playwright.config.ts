import { defineConfig, devices } from "@playwright/test";

const basePath = process.env.GITHUB_ACTIONS === "true" ? "/Test" : "";
const port = Number(process.env.NOVA_E2E_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}${basePath}/`;

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node scripts/serve-static.mjs",
    url: baseURL,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: String(port),
      NOVA_BASE_PATH: basePath,
    },
  },
});
