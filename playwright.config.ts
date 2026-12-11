import { defineConfig, devices } from "@playwright/test";

const defaultBaseURL = "http://127.0.0.1:3100";
// Same build, started with the mock vision provider enabled.
const visionMockBaseURL = "http://127.0.0.1:3101";

export default defineConfig({
  expect: {
    timeout: 10_000,
  },
  fullyParallel: true,
  reporter: [["list"]],
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: {
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "npm run start -- -H 127.0.0.1 -p 3100",
      reuseExistingServer: true,
      timeout: 120_000,
      url: defaultBaseURL,
    },
    {
      command: "npm run start -- -H 127.0.0.1 -p 3101",
      env: { VISION_AI_MODE: "mock" },
      reuseExistingServer: true,
      timeout: 120_000,
      url: visionMockBaseURL,
    },
  ],
  projects: [
    {
      name: "chromium",
      testIgnore: /vision-mock\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: defaultBaseURL },
    },
    {
      name: "vision-mock",
      testMatch: /vision-mock\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: visionMockBaseURL },
    },
  ],
});
