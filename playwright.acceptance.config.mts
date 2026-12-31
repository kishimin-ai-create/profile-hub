import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";
import { supportedBrowsers } from "./packages/config/playwright/browsers.ts";

const root = import.meta.dirname;

const testDir = defineBddConfig({
  features: "acceptance/features/**/*.feature",
  steps: "acceptance/steps/**/*.ts",
  // Outside acceptance/, which holds only what a person wrote.
  outputDir: join(root, ".features-gen"),
});

const application = (name: string, port: number) => ({
  command: "bun run dev",
  cwd: join(root, "apps", name),
  url: `http://localhost:${port.toString()}`,
  reuseExistingServer: !process.env.CI,
});

// Recorded at the size of each screen, or a phone would be a small strip in a wide picture.
const recorded = supportedBrowsers(devices).map(({ name, use }) => ({
  name,
  use: { ...use, video: { mode: "on" as const, size: use.viewport } },
}));

export default defineConfig({
  testDir,
  outputDir: join(root, "test-results"),
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["json", { outputFile: join(root, "test-results", "report.json") }]],
  use: {
    actionTimeout: 10_000,
    baseURL: "http://localhost:3000",
    // Slow enough for a person to follow in the recording.
    launchOptions: { slowMo: 300 },
  },
  projects: recorded,
  webServer: [application("public-web", 3000), application("admin-web", 3002)],
});
