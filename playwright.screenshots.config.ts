import { defineConfig, devices } from "@playwright/test";

/**
 * Regenerates the README screenshots and demo GIF frames from the real app.
 * Run with `npm run screenshots` (builds first), then `python3 scripts/make-demo-gif.py`.
 */
export default defineConfig({
  reporter: [["list"]],
  testDir: "./tests/screenshots",
  timeout: 180_000,
  use: {
    baseURL: "http://127.0.0.1:3100",
    ...devices["Desktop Chrome"],
    viewport: { height: 900, width: 1440 },
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3100",
    reuseExistingServer: true,
    timeout: 120_000,
    url: "http://127.0.0.1:3100",
  },
});
