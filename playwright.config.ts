import { defineConfig, devices } from "@playwright/test";

const target = process.env.ASCIORA_TEST_URL ?? process.env.KREYX_TEST_URL;
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  timeout: 120000,
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    channel: "chromium",
    baseURL: target ?? "http://127.0.0.1:3100",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure",
  },
  webServer: target ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 90000,
  },
});
