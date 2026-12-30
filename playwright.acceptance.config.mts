import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const root = import.meta.dirname;
const size = { width: 1280, height: 720 };

const testDir = defineBddConfig({
  features: "acceptance/features/**/*.feature",
  steps: "acceptance/steps/**/*.ts",
  language: "ja",
  // Outside acceptance/, where `bun test ./acceptance` would collect the output.
  outputDir: join(root, ".features-gen"),
});

const application = (name: string, port: number) => ({
  command: "bun run dev",
  cwd: join(root, "apps", name),
  url: `http://localhost:${port}`,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  testDir,
  outputDir: join(root, "test-results"),
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["json", { outputFile: join(root, "test-results", "report.json") }]],
  use: {
    viewport: size,
    actionTimeout: 10_000,
    video: { mode: "on", size },
    // Slow enough for a person to follow in the recording.
    launchOptions: { slowMo: 300 },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: size } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: size } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: size } },
  ],
  webServer: [application("public-web", 3000), application("admin-web", 3002)],
});
