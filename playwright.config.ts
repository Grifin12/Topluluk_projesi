import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  reporter: "list",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3177",
    channel: "msedge",
    headless: true,
    trace: "off",
  },
  webServer: {
    command: "npm run start -- -p 3177",
    url: "http://127.0.0.1:3177",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
