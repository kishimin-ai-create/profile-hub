import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const application = process.cwd();
const baseURL = "http://localhost:6006";

/** Takes the screenshots that reg-suit compares. Runs in the directory of an application. */
export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: "stories.capture.ts",
  outputDir: join(application, "test-results"),
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { ...devices["Desktop Chrome"], viewport: { width: 800, height: 600 }, baseURL },
  webServer: {
    command: "vite preview --outDir storybook-static --port 6006 --strictPort",
    cwd: application,
    url: `${baseURL}/index.json`,
  },
});
