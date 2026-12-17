import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  timeout: 120000,
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    channel: "chromium",
    baseURL: process.env.KREYX_TEST_URL ?? "http://127.0.0.1:3100",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure",
  },
  webServer: process.env.KREYX_TEST_URL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 90000,
  },
});
