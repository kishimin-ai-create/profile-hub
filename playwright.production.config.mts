import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import acceptance from "./playwright.acceptance.config.mts";
import { supportedBrowsers } from "./packages/config/playwright/browsers.ts";
import { productionTests } from "./packages/config/playwright/production.ts";

const addressIn = (name: string) => {
  const address = process.env[name];
  if (!address) {
    throw new Error(`${name} is not set, so there is no production site to test.`);
  }
  return address;
};

// The steps read this one themselves, because Playwright has room for one address only.
addressIn("ADMIN_WEB_URL");

/**
 * The same features and steps as in a pull request, against the released sites. It records
 * nothing: this repository is public, and a trace would show how the administrator signs in.
 */
export default defineConfig({
  ...(acceptance.testDir === undefined ? {} : { testDir: acceptance.testDir }),
  outputDir: join(import.meta.dirname, "test-results"),
  grep: productionTests,
  forbidOnly: true,
  // Two browsers at once would overwrite each other's introduction.
  workers: 1,
  reporter: "list",
  use: {
    actionTimeout: 10_000,
    baseURL: addressIn("PUBLIC_WEB_URL"),
    screenshot: "off",
    trace: "off",
    video: "off",
  },
  projects: supportedBrowsers(devices),
});
