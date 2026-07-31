import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Managed environments pre-install Chromium outside Playwright's registry.
const preinstalledChromium = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3000",
    launchOptions: fs.existsSync(preinstalledChromium)
      ? { executablePath: preinstalledChromium }
      : {},
  },
  webServer: {
    command: "npm run start",
    url: "http://localhost:3000/visaworx",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
