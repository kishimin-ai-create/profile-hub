import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Given, Then } = createBdd();

Given("the public site is open", async ({ page }) => {
  await page.goto("http://localhost:3000/");
});
Then("{string} is shown", async ({ page }, text: string) => {
  await expect(page.getByText(text)).toBeVisible();
});
