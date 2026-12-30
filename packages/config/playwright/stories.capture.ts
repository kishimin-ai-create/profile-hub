import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

interface StoryIndex {
  entries: Record<string, { id: string; type: "story" | "docs" }>;
}

const { entries } = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as StoryIndex;

// The visible page is not enough: a play function may still be changing it.
const outcome = 'globalThis.__STORYBOOK_ADDONS_CHANNEL__?.last("storyFinished")?.[0].status';

Object.values(entries)
  .filter(({ type }) => type === "story")
  .forEach(({ id }) => {
    test(id, async ({ page }) => {
      await page.goto(`/iframe.html?id=${id}&viewMode=story`);
      await expect.poll(() => page.evaluate(outcome)).toBe("success");
      // Storybook also calls a story successful when its component throws.
      await expect(page.locator("body")).toHaveClass(/\bsb-show-main\b/);
      await page.screenshot({
        path: join("__screenshots__", `${id}.png`),
        fullPage: true,
        animations: "disabled",
      });
    });
  });
